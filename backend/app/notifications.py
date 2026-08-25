"""
Notification creation helpers.

All in-app notifications flow through create_notification(). Callers commit
the session after adding their own objects; notifications are added to the
same transaction so they are written atomically.
"""

from __future__ import annotations

from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Notification


async def create_notification(
    db: AsyncSession,
    *,
    account_id: UUID,
    type: str,
    title: str,
    body: str,
    payload: dict | None = None,
) -> None:
    """Add a Notification to the current session (caller must commit)."""
    db.add(
        Notification(
            account_id=account_id,
            type=type,
            title=title,
            body=body,
            payload=payload or {},
        )
    )


# ── Typed helpers keep callers free of magic strings ──────────────────────────

async def notify_reply(db: AsyncSession, *, post_author_account_id: UUID, post_id: UUID) -> None:
    """Notify the post author that someone replied — privacy-safe wording."""
    await create_notification(
        db,
        account_id=post_author_account_id,
        type='reply',
        title='Someone replied to something you shared.',
        body='Someone heard you. They left a response.',
        payload={'postId': str(post_id)},
    )


async def notify_match(db: AsyncSession, *, account_id: UUID, conversation_id: UUID) -> None:
    """Notify a matched user that their anonymous conversation is ready."""
    await create_notification(
        db,
        account_id=account_id,
        type='match',
        title='You found someone.',
        body='Someone else is here too. Your anonymous conversation has started.',
        payload={'conversationId': str(conversation_id)},
    )


async def notify_reaction(
    db: AsyncSession,
    *,
    post_author_account_id: UUID,
    reaction_label: str,
    post_id: UUID,
) -> None:
    """Notify the post author of a supportive reaction — no content leaked."""
    await create_notification(
        db,
        account_id=post_author_account_id,
        type='reaction',
        title='Someone reached out.',
        body=f'{reaction_label} — someone responded to what you shared.',
        payload={'postId': str(post_id)},
    )
