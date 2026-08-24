from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.deps import get_current_account
from app.db import get_db
from app.models import Account, Block, Post, Reply, Report
from app.schemas import BlockRequest, ReportRequest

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


@router.post('/v1/blocks', status_code=204)
async def block_identity(
    body: BlockRequest,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    blocked_account = (
        await db.execute(
            select(Account).where(Account.identity_id == body.identityId if hasattr(Account, 'identity_id') else Account.id == body.identityId)
        )
    ).scalar_one_or_none()
    if blocked_account is None or blocked_account.id == account.id:
        raise HTTPException(status_code=400, detail='Cannot block this account')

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


@router.delete('/v1/blocks/{identity_id}', status_code=204)
async def unblock(
    identity_id: UUID,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    blocked = (
        await db.execute(
            select(Account).where(Account.identity_id == identity_id if hasattr(Account, 'identity_id') else Account.id == identity_id)
        )
    ).scalar_one_or_none()
    if blocked is None:
        return
    await db.execute(
        Block.__table__.delete()
        .where(Block.account_id == account.id)
        .where(Block.blocked_account_id == blocked.id)
    )
    await db.commit()
