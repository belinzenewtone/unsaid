from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.deps import get_current_account
from app.db import get_db
from app.models import Account, AnalyticsEvent, Notification
from app.schemas import AnalyticsEventIn, NotificationOut

router = APIRouter(tags=['misc'])


@router.post('/v1/analytics/events', status_code=204)
async def track(
    body: AnalyticsEventIn,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    # Whitelist of allowed event names; everything else is dropped.
    allowed = {
        'account_created', 'onboarding_completed', 'persona_created',
        'post_created', 'post_viewed', 'reaction_added', 'reply_created',
        'match_requested', 'match_found', 'conversation_started',
        'conversation_ended', 'post_reported', 'content_deleted',
    }
    if body.event not in allowed:
        return
    # Drop any sensitive-looking property values (defense in depth).
    sanitized: dict = {}
    if body.properties:
        for k, v in body.properties.items():
            if k in ('content', 'text', 'body', 'message', 'journal'):
                continue
            if isinstance(v, str) and len(v) > 200:
                continue
            sanitized[k] = v
    db.add(AnalyticsEvent(account_id=account.id, event=body.event, properties=sanitized))
    await db.commit()


@router.get('/v1/notifications', response_model=list[NotificationOut])
async def list_notifications(
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[NotificationOut]:
    rows = (
        await db.execute(
            select(Notification)
            .where(Notification.account_id == account.id)
            .order_by(Notification.created_at.desc())
            .limit(50)
        )
    ).scalars().all()
    return [
        NotificationOut(
            id=n.id, type=n.type, title=n.title, body=n.body, read=n.read_at is not None, createdAt=n.created_at
        )
        for n in rows
    ]


@router.post('/v1/notifications/{notification_id}/read', status_code=204)
async def mark_read(
    notification_id: str,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    from datetime import datetime, timezone
    n = (
        await db.execute(
            select(Notification).where(Notification.id == notification_id).where(Notification.account_id == account.id)
        )
    ).scalar_one_or_none()
    if n is None:
        return
    n.read_at = datetime.now(timezone.utc)
    await db.commit()
