from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.deps import get_current_account
from app.db import get_db
from app.models import Account, AccountStatus, MagicLink, Session
from app.personas import generate_persona
from app.schemas import (
    AnonymousIdentityOut,
    AuthResponse,
    LoginRequest,
    MagicLinkConsume,
    MagicLinkRequest,
    PublicAccount,
    RefreshResponse,
    SignupRequest,
)
from app.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.rate_limit import check_rate_limit

router = APIRouter(prefix='/v1/auth', tags=['auth'])


async def _issue_tokens(
    db: AsyncSession, account: Account, request: Request
) -> tuple[str, str, datetime, datetime]:
    settings = get_settings()
    access_token, access_exp = create_access_token(account.id, account.identity.id)
    refresh_token, refresh_exp = create_refresh_token(account.id)

    session = Session(
        account_id=account.id,
        refresh_token_hash=hash_token(refresh_token),
        user_agent=(request.headers.get('user-agent') or '')[:500] or None,
        expires_at=refresh_exp,
    )
    db.add(session)
    await db.commit()
    return access_token, refresh_token, access_exp, refresh_exp


@router.post('/signup', response_model=AuthResponse)
async def signup(
    body: SignupRequest,
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthResponse:
    settings = get_settings()
    ok, _ = await check_rate_limit(f'signup:{body.email}', limit=5, window_seconds=3600)
    if not ok:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail='Too many attempts')

    existing = (await db.execute(select(Account).where(Account.email == body.email))).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail='An account with that email already exists.')

    display_name, avatar_seed = generate_persona()
    account = Account(
        email=body.email,
        password_hash=hash_password(body.password),
        status=AccountStatus.active.value,
    )
    db.add(account)
    await db.flush()

    from app.models import AnonymousIdentity
    identity = AnonymousIdentity(
        account_id=account.id,
        display_name=display_name,
        avatar_seed=avatar_seed,
        is_temporary=False,
    )
    db.add(identity)
    await db.commit()
    await db.refresh(account, attribute_names=['identity'])

    access, refresh, _, _ = await _issue_tokens(db, account, request)
    return AuthResponse(
        accessToken=access,
        refreshToken=refresh,
        account=PublicAccount.from_account(account),
        identity=AnonymousIdentityOut.from_identity(identity),
    )


@router.post('/login', response_model=AuthResponse)
async def login(
    body: LoginRequest,
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthResponse:
    ok, _ = await check_rate_limit(f'login:{body.email}', limit=10, window_seconds=600)
    if not ok:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail='Too many attempts')

    result = await db.execute(select(Account).where(Account.email == body.email))
    account = result.scalar_one_or_none()
    if account is None or account.password_hash is None or not verify_password(body.password, account.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid credentials')
    if account.status == AccountStatus.suspended.value:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Account suspended')
    if account.status == AccountStatus.deleted.value:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Account not found')

    from sqlalchemy.orm import selectinload
    refreshed = (await db.execute(
        select(Account).where(Account.id == account.id).options(selectinload(Account.identity))
    )).scalar_one()

    access, refresh, _, _ = await _issue_tokens(db, refreshed, request)
    return AuthResponse(
        accessToken=access,
        refreshToken=refresh,
        account=PublicAccount.from_account(refreshed),
        identity=AnonymousIdentityOut.from_identity(refreshed.identity),
    )


@router.post('/magic-link', response_model=dict)
async def request_magic_link(
    body: MagicLinkRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    settings = get_settings()
    ok, _ = await check_rate_limit(f'magic:{body.email}', limit=5, window_seconds=3600)
    if not ok:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail='Too many attempts')

    # Always return success to prevent enumeration, but only actually email if account exists.
    account = (await db.execute(select(Account).where(Account.email == body.email))).scalar_one_or_none()
    if account is not None:
        raw = secrets.token_urlsafe(32)
        link = MagicLink(
            email=body.email,
            token_hash=hash_token(raw),
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=settings.magic_link_ttl_minutes),
        )
        db.add(link)
        await db.commit()
        # In production: send email. For dev we just return the token in logs.
        import logging
        logging.getLogger(__name__).info('magic_link_issued email=%s token=%s', body.email, raw)
    return {'sent': True}


@router.post('/magic-link/consume', response_model=AuthResponse)
async def consume_magic_link(
    body: MagicLinkConsume,
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthResponse:
    token_hash = hash_token(body.token)
    link = (await db.execute(select(MagicLink).where(MagicLink.token_hash == token_hash))).scalar_one_or_none()
    if link is None or link.consumed_at is not None or link.expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Invalid or expired link')
    link.consumed_at = datetime.now(timezone.utc)
    account = (await db.execute(select(Account).where(Account.email == link.email))).scalar_one_or_none()
    if account is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Account not found')
    await db.commit()

    from sqlalchemy.orm import selectinload
    refreshed = (await db.execute(
        select(Account).where(Account.id == account.id).options(selectinload(Account.identity))
    )).scalar_one()
    access, refresh, _, _ = await _issue_tokens(db, refreshed, request)
    return AuthResponse(
        accessToken=access,
        refreshToken=refresh,
        account=PublicAccount.from_account(refreshed),
        identity=AnonymousIdentityOut.from_identity(refreshed.identity),
    )


@router.post('/refresh', response_model=RefreshResponse)
async def refresh(
    body: dict,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> RefreshResponse:
    refresh_token = body.get('refreshToken')
    if not refresh_token:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Missing refreshToken')
    try:
        payload = decode_token(refresh_token, expected_type='refresh')
    except ValueError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid refresh token')
    account_id = UUID(payload['sub'])

    session = (
        await db.execute(
            select(Session)
            .where(Session.account_id == account_id)
            .where(Session.refresh_token_hash == hash_token(refresh_token))
        )
    ).scalar_one_or_none()
    if session is None or session.revoked_at is not None or session.expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Session expired')

    account = (await db.execute(select(Account).where(Account.id == account_id))).scalar_one_or_none()
    if account is None or account.status == AccountStatus.deleted.value:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Account not found')

    access_token, _ = create_access_token(account.id, account.identity.id)
    new_refresh, new_exp = create_refresh_token(account.id)
    session.refresh_token_hash = hash_token(new_refresh)
    session.expires_at = new_exp
    await db.commit()
    return RefreshResponse(accessToken=access_token, refreshToken=new_refresh)


@router.post('/logout', status_code=204)
async def logout(
    body: dict,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    refresh_token = body.get('refreshToken') if body else None
    if refresh_token:
        await db.execute(
            Session.__table__.update()
            .where(Session.refresh_token_hash == hash_token(refresh_token))
            .where(Session.account_id == account.id)
            .values(revoked_at=datetime.now(timezone.utc))
        )
        await db.commit()
    else:
        # Revoke all sessions for this account (sign out everywhere).
        await db.execute(
            Session.__table__.update()
            .where(Session.account_id == account.id)
            .where(Session.revoked_at.is_(None))
            .values(revoked_at=datetime.now(timezone.utc))
        )
        await db.commit()


@router.get('/me')
async def me(
    account: Annotated[Account, Depends(get_current_account)],
) -> dict:
    return {
        'account': PublicAccount.from_account(account).model_dump(by_alias=True),
        'identity': AnonymousIdentityOut.from_identity(account.identity).model_dump(by_alias=True),
    }


@router.delete('/me', status_code=204)
async def delete_account(
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Account deletion: soft-delete the account, anonymize community content."""
    from app.models import Post, Reply, JournalEntry
    now = datetime.now(timezone.utc)
    account.status = AccountStatus.deleted.value
    account.deleted_at = now
    # Soft-delete private journal entries.
    await db.execute(
        JournalEntry.__table__.update()
        .where(JournalEntry.account_id == account.id)
        .where(JournalEntry.deleted_at.is_(None))
        .values(deleted_at=now)
    )
    # Soft-delete posts (community content), keep for moderation review.
    await db.execute(
        Post.__table__.update()
        .where(Post.identity_id == account.identity.id)
        .where(Post.deleted_at.is_(None))
        .values(deleted_at=now, hidden_by_viewer=True)
    )
    await db.execute(
        Reply.__table__.update()
        .where(Reply.identity_id == account.identity.id)
        .where(Reply.deleted_at.is_(None))
        .values(deleted_at=now)
    )
    # Revoke all sessions.
    await db.execute(
        Session.__table__.update()
        .where(Session.account_id == account.id)
        .where(Session.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    await db.commit()
