from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.deps import get_current_account
from app.db import get_db
from app.models import Account, AnonymousIdentity, Block, Post, Reply, Report
from app.schemas import BlockRequest, ReportRequest, AnonymousIdentityOut

router = APIRouter(tags=['safety'])


@router.post('/v1/reports', status_code=201)
async def report_content(
    body: ReportRequest,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    if body.targetType == 'post':
        target = (
            await db.execute(select(Post).where(Post.id == body.targetId))
        ).scalar_one_or_none()
    elif body.targetType == 'reply':
        target = (
            await db.execute(select(Reply).where(Reply.id == body.targetId))
        ).scalar_one_or_none()
    else:
        target = None
    if body.targetType in ('post', 'reply') and target is None:
        raise HTTPException(status_code=404, detail='Target not found')

    r = Report(
        reporter_account_id=account.id,
        target_type=body.targetType,
        target_id=body.targetId,
        reason=body.reason,
        details=body.details,
        risk_score=80 if body.reason in ('self_harm', 'threats') else 40,
    )
    db.add(r)
    await db.commit()
    await db.refresh(r)
    return {'id': str(r.id)}


async def _resolve_identity_to_account(db: AsyncSession, identity_id: UUID) -> Account | None:
    """Look up the Account that owns a given AnonymousIdentity id."""
    identity = (
        await db.execute(select(AnonymousIdentity).where(AnonymousIdentity.id == identity_id))
    ).scalar_one_or_none()
    if identity is None:
        return None
    return (
        await db.execute(select(Account).where(Account.id == identity.account_id))
    ).scalar_one_or_none()


@router.post('/v1/blocks', status_code=204)
async def block_identity(
    body: BlockRequest,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    blocked_account = await _resolve_identity_to_account(db, body.identityId)
    if blocked_account is None:
        raise HTTPException(status_code=404, detail='Identity not found')
    if blocked_account.id == account.id:
        raise HTTPException(status_code=400, detail='Cannot block yourself')

    existing = (
        await db.execute(
            select(Block)
            .where(Block.account_id == account.id)
            .where(Block.blocked_account_id == blocked_account.id)
        )
    ).scalar_one_or_none()
    if existing is not None:
        return
    db.add(Block(account_id=account.id, blocked_account_id=blocked_account.id))
    await db.commit()


@router.get('/v1/blocks', response_model=list[AnonymousIdentityOut])
async def list_blocks(
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[AnonymousIdentityOut]:
    rows = (
        await db.execute(select(Block).where(Block.account_id == account.id))
    ).scalars().all()
    blocked_account_ids = [b.blocked_account_id for b in rows]
    if not blocked_account_ids:
        return []
    identities = (
        await db.execute(
            select(AnonymousIdentity).where(AnonymousIdentity.account_id.in_(blocked_account_ids))
        )
    ).scalars().all()
    return [AnonymousIdentityOut.from_identity(i) for i in identities]


@router.delete('/v1/blocks/{identity_id}', status_code=204)
async def unblock(
    identity_id: UUID,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    blocked_account = await _resolve_identity_to_account(db, identity_id)
    if blocked_account is None:
        return
    await db.execute(
        Block.__table__.delete()
        .where(Block.account_id == account.id)
        .where(Block.blocked_account_id == blocked_account.id)
    )
    await db.commit()
