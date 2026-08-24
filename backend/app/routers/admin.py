from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.deps import require_admin
from app.db import get_db
from app.models import (
    Account,
    AccountStatus,
    AnalyticsEvent,
    AnonymousIdentity,
    MatchingRequest,
    MatchingStatus,
    ModerationAction,
    Post,
    Reply,
    Report,
)
from app.schemas import (
    AdminOverview,
    AdminReportItem,
    AdminResolveRequest,
    AdminSuspendRequest,
    AdminUserItem,
    AnonymousIdentityOut,
    PaginatedResponse,
    PublicAccount,
)

router = APIRouter(prefix='/admin', tags=['admin'])


@router.get('/overview', response_model=AdminOverview)
async def overview(
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[Account, Depends(require_admin)],
) -> AdminOverview:
    now = datetime.now(timezone.utc)
    day_ago = now - timedelta(days=1)

    open_reports = (
        await db.execute(
            select(func.count(Report.id)).where(Report.status.in_(['open', 'reviewing']))
        )
    ).scalar_one()

    queue_depth = (
        await db.execute(
            select(func.count(Report.id)).where(Report.status == 'open')
        )
    ).scalar_one()

    high_risk = (
        await db.execute(
            select(func.count(Post.id))
            .where(Post.moderation_status == 'pending')
            .where(Post.risk_score >= 60)
        )
    ).scalar_one()

    active_users_24h = (
        await db.execute(
            select(func.count(AnalyticsEvent.account_id.distinct()))
            .where(AnalyticsEvent.created_at >= day_ago)
        )
    ).scalar_one()

    new_posts_24h = (
        await db.execute(
            select(func.count(Post.id))
            .where(Post.created_at >= day_ago)
            .where(Post.deleted_at.is_(None))
        )
    ).scalar_one()

    requested = (
        await db.execute(
            select(func.count(MatchingRequest.id)).where(MatchingRequest.status == MatchingStatus.matched.value)
        )
    ).scalar_one()
    requested_total = (
        await db.execute(select(func.count(MatchingRequest.id)))
    ).scalar_one()
    success_rate = (requested / requested_total) if requested_total else 0.0

    return AdminOverview(
        openReports=open_reports,
        queueDepth=queue_depth,
        highRiskItems=high_risk,
        activeUsers24h=active_users_24h,
        newPosts24h=new_posts_24h,
        matchSuccessRate=float(success_rate),
    )


@router.get('/reports')
async def list_reports(
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[Account, Depends(require_admin)],
    status_filter: str = 'open',
    cursor: str | None = None,
    limit: int = 30,
) -> dict:
    stmt = select(Report)
    if status_filter and status_filter != 'all':
        stmt = stmt.where(Report.status == status_filter)
    if cursor:
        try:
            from base64 import urlsafe_b64decode
            decoded = urlsafe_b64decode(cursor.encode()).decode()
            ts_str, rid = decoded.split('|', 1)
            ts = datetime.fromisoformat(ts_str)
            stmt = stmt.where((Report.created_at < ts) | ((Report.created_at == ts) & (Report.id < UUID(rid))))
        except Exception:
            pass
    stmt = stmt.order_by(Report.created_at.desc(), Report.id.desc()).limit(limit + 1)
    rows = (await db.execute(stmt)).scalars().all()
    has_more = len(rows) > limit
    rows = rows[:limit]

    items: list[dict] = []
    for r in rows:
        snippet = ''
        if r.target_type == 'post':
            p = (await db.execute(select(Post).where(Post.id == r.target_id))).scalar_one_or_none()
            if p:
                snippet = p.content[:160]
        elif r.target_type == 'reply':
            p = (await db.execute(select(Reply).where(Reply.id == r.target_id))).scalar_one_or_none()
            if p:
                snippet = p.content[:160]
        items.append({
            'id': str(r.id),
            'targetType': r.target_type,
            'targetId': str(r.target_id),
            'reason': r.reason,
            'status': r.status,
            'riskScore': r.risk_score,
            'createdAt': r.created_at.isoformat(),
            'snippet': snippet,
        })

    next_cursor = None
    if has_more and rows:
        from base64 import urlsafe_b64encode
        last = rows[-1]
        next_cursor = urlsafe_b64encode(f'{last.created_at.isoformat()}|{last.id}'.encode()).decode()
    return {'items': items, 'nextCursor': next_cursor, 'hasMore': has_more}


@router.post('/reports/{report_id}/resolve', status_code=204)
async def resolve_report(
    report_id: UUID,
    body: AdminResolveRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[Account, Depends(require_admin)],
) -> None:
    r = (
        await db.execute(select(Report).where(Report.id == report_id))
    ).scalar_one_or_none()
    if r is None:
        raise HTTPException(status_code=404, detail='Report not found')

    now = datetime.now(timezone.utc)
    if body.action in ('remove', 'restrict'):
        if r.target_type == 'post':
            await db.execute(
                Post.__table__.update().where(Post.id == r.target_id).values(moderation_status='removed', deleted_at=now)
            )
        elif r.target_type == 'reply':
            await db.execute(
                Reply.__table__.update().where(Reply.id == r.target_id).values(moderation_status='removed', deleted_at=now)
            )
    if body.action == 'suspend' or body.action == 'ban':
        owner_account_id: UUID | None = None
        if r.target_type == 'post':
            p = (await db.execute(select(Post).where(Post.id == r.target_id))).scalar_one_or_none()
            if p:
                iden = (await db.execute(select(AnonymousIdentity).where(AnonymousIdentity.id == p.identity_id))).scalar_one_or_none()
                if iden:
                    owner_account_id = iden.account_id
        elif r.target_type == 'reply':
            rp = (await db.execute(select(Reply).where(Reply.id == r.target_id))).scalar_one_or_none()
            if rp:
                iden = (await db.execute(select(AnonymousIdentity).where(AnonymousIdentity.id == rp.identity_id))).scalar_one_or_none()
                if iden:
                    owner_account_id = iden.account_id
        if owner_account_id is not None:
            await db.execute(
                Account.__table__.update()
                .where(Account.id == owner_account_id)
                .values(status='suspended' if body.action == 'suspend' else 'deleted', deleted_at=now if body.action == 'ban' else None)
            )

    r.status = 'resolved' if body.action != 'reverse' else 'dismissed'
    r.resolved_at = now
    r.resolved_by_account_id = admin.id
    db.add(ModerationAction(
        moderator_account_id=admin.id,
        target_type=r.target_type,
        target_id=r.target_id,
        action=body.action,
        note=body.note,
    ))
    await db.commit()


@router.get('/users')
async def list_users(
    db: Annotated[AsyncSession, Depends(get_db)],
    _: Annotated[Account, Depends(require_admin)],
    cursor: str | None = None,
    q: str | None = None,
    limit: int = 30,
) -> dict:
    stmt = select(Account)
    if q:
        stmt = stmt.where(Account.email.ilike(f'%{q}%'))
    if cursor:
        try:
            from base64 import urlsafe_b64decode
            decoded = urlsafe_b64decode(cursor.encode()).decode()
            ts_str, aid = decoded.split('|', 1)
            ts = datetime.fromisoformat(ts_str)
            stmt = stmt.where((Account.created_at < ts) | ((Account.created_at == ts) & (Account.id < UUID(aid))))
        except Exception:
            pass
    stmt = stmt.order_by(Account.created_at.desc(), Account.id.desc()).limit(limit + 1)
    rows = (await db.execute(stmt)).scalars().all()
    has_more = len(rows) > limit
    rows = rows[:limit]

    items = []
    for a in rows:
        post_count = (
            await db.execute(
                select(func.count(Post.id))
                .where(Post.identity_id == a.identity.id if a.identity else None)
            )
        ).scalar_one()
        report_count = (
            await db.execute(
                select(func.count(Report.id))
                .where(Report.target_id == a.identity.id if a.identity else None)
                .where(Report.target_type == 'identity')
            )
        ).scalar_one()
        if a.identity is None:
            continue
        items.append({
            'id': str(a.id),
            'identity': AnonymousIdentityOut.from_identity(a.identity).model_dump(by_alias=True),
            'status': a.status,
            'createdAt': a.created_at.isoformat(),
            'postCount': post_count,
            'reportCount': report_count,
        })
    next_cursor = None
    if has_more and rows:
        from base64 import urlsafe_b64encode
        last = rows[-1]
        next_cursor = urlsafe_b64encode(f'{last.created_at.isoformat()}|{last.id}'.encode()).decode()
    return {'items': items, 'nextCursor': next_cursor, 'hasMore': has_more}


@router.post('/users/{user_id}/suspend', status_code=204)
async def suspend_user(
    user_id: UUID,
    body: AdminSuspendRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    admin: Annotated[Account, Depends(require_admin)],
) -> None:
    a = (await db.execute(select(Account).where(Account.id == user_id))).scalar_one_or_none()
    if a is None:
        raise HTTPException(status_code=404, detail='User not found')
    a.status = AccountStatus.suspended.value
    db.add(ModerationAction(
        moderator_account_id=admin.id,
        target_type='account',
        target_id=a.id,
        action='suspend',
        note=body.reason,
    ))
    await db.commit()
