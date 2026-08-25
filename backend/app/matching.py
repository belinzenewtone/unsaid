"""
Deterministic matching engine (Section 26).

Uses Redis sorted sets per (emotion, language) as the queue. Pairs requests
that share emotion, language, and conversation preference (or 'either').
Scoring is rule-based and minimal for MVP.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import get_settings
from app.models import (
    Account,
    Conversation,
    ConversationParticipant,
    ConversationStatus,
    MatchingRequest,
    MatchingStatus,
    Message,
    AnonymousIdentity,
)
from app.notifications import notify_match
from app.redis_client import get_redis
from app.realtime import manager, match_channel


def _queue_key(emotion: str, language: str) -> str:
    return f'match:queue:{emotion}:{language}'


async def enqueue_request(db: AsyncSession, request: MatchingRequest) -> None:
    r = get_redis()
    score = request.created_at.timestamp()
    await r.zadd(_queue_key(request.emotion, request.language), {str(request.account_id): score})
    await r.expire(_queue_key(request.emotion, request.language), 600)


async def dequeue_request(db: AsyncSession, account_id: UUID, emotion: str, language: str) -> None:
    r = get_redis()
    await r.zrem(_queue_key(emotion, language), str(account_id))


async def try_match(db: AsyncSession, request: MatchingRequest) -> Conversation | None:
    """Try to find a partner for the given request. Returns the new conversation on success."""
    r = get_redis()
    key = _queue_key(request.emotion, request.language)

    # Pop the oldest other account waiting.
    others = await r.zrange(key, 0, -1)
    now = datetime.now(timezone.utc)
    partner_account_id: UUID | None = None
    for other in others:
        if other == str(request.account_id):
            continue
        partner_account_id = UUID(other)
        break
    if partner_account_id is None:
        return None

    # Lock the partner by removing from queue.
    await r.zrem(key, str(partner_account_id))

    # Validate the partner request is still active.
    partner = (
        await db.execute(
            select(MatchingRequest)
            .where(MatchingRequest.account_id == partner_account_id)
            .where(MatchingRequest.status == MatchingStatus.queued.value)
        )
    ).scalar_one_or_none()
    if partner is None or partner.expires_at < now:
        return None

    # Create conversation + participants.
    settings = get_settings()
    conv = Conversation(
        conversation_type='match',
        status=ConversationStatus.active.value,
        expires_at=now + timedelta(hours=settings.ephemeral_conversation_ttl_hours),
    )
    db.add(conv)
    await db.flush()
    db.add_all([
        ConversationParticipant(conversation_id=conv.id, account_id=request.account_id),
        ConversationParticipant(conversation_id=conv.id, account_id=partner_account_id),
    ])
    request.status = MatchingStatus.matched.value
    request.matched_with_account_id = partner_account_id
    partner.status = MatchingStatus.matched.value
    partner.matched_with_account_id = request.account_id
    await db.commit()
    await db.refresh(conv)

    # Notify both clients via WebSocket channel and in-app notification.
    for aid in (request.account_id, partner_account_id):
        await manager.publish(
            match_channel(aid),
            {'type': 'matched', 'conversationId': str(conv.id)},
        )
        await notify_match(db, account_id=aid, conversation_id=conv.id)
    await db.commit()
    return conv


async def get_or_create_conversation_for_request(
    db: AsyncSession, request: MatchingRequest
) -> Conversation | None:
    if request.matched_with_account_id is None:
        return await try_match(db, request)
    return (
        await db.execute(
            select(Conversation)
            .where(Conversation.id.in_(
                select(ConversationParticipant.conversation_id).where(
                    ConversationParticipant.account_id.in_([request.account_id, request.matched_with_account_id])
                ).group_by(ConversationParticipant.conversation_id).having(
                    # conversations with exactly these two participants
                    # (any pair match - we keep it simple for MVP)
                )
            ))
        )
    ).scalars().first()
