"""
Dependency providers for FastAPI routes.

`get_current_account` is the gate every protected route uses. It derives the
account from the JWT and never trusts a client-supplied account id.
"""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db import get_db
from app.models import Account, AnonymousIdentity
from app.security import decode_token


async def get_current_account(
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Account:
    auth = request.headers.get('authorization') or request.headers.get('Authorization')
    if not auth or not auth.lower().startswith('bearer '):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Missing token')
    token = auth.split(' ', 1)[1].strip()
    try:
        payload = decode_token(token, expected_type='access')
    except ValueError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid token')
    account_id = UUID(payload['sub'])
    result = await db.execute(
        select(Account)
        .where(Account.id == account_id)
        .options(selectinload(Account.identity))
    )
    account = result.scalar_one_or_none()
    if account is None or account.status == 'deleted':
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Account not found')
    if account.status == 'suspended':
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Account suspended')
    return account


async def get_current_identity(
    account: Annotated[Account, Depends(get_current_account)],
) -> AnonymousIdentity:
    if account.identity is None:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail='Identity missing')
    return account.identity


async def require_admin(
    account: Annotated[Account, Depends(get_current_account)],
) -> Account:
    if not account.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Admin only')
    return account
