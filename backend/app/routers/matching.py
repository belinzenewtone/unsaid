from __future__ import annotations

import asyncio
from datetime import datetime, timedelta, timezone
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.deps import get_current_account
from app.db import get_db
from app.matching import dequeue_request, enqueue_request, get_or_create_conversation_for_request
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
from app.moderation import moderate_content
from app.rate_limit import check_rate_limit
from app.realtime import conversation_channel, manager, match_channel
from app.schemas import (
    AnonymousIdentityOut,
    ConversationDetail,
    ConversationOut,
    MatchOut,
    MatchRequestBody,
    MatchStatusOut,
    MessageOut,
    SendMessageRequest,
)

router = APIRouter(tags=['matching & chat'])


@router.post('/v1/matching/request', response_model=MatchStatusOut)
async def request_match(
    body: MatchRequestBody,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> MatchStatusOut:
    settings = get_settings()
    existing = (
        await db.execute(
            select(MatchingRequest)
            .where(MatchingRequest.account_id == account.id)
            .where(MatchingRequest.status.in_([MatchingStatus.queued.value, MatchingStatus.searching.value, MatchingStatus.matched.value]))
        )
    ).scalar_one_or_none()
    if existing is not None:
        if existing.status == MatchingStatus.matched.value:
            return await _build_status(db, existing)
        # Already queued - just try to match now.
        conv = await get_or_create_conversation_for_request(db, existing)
        if conv is not None:
            return await _build_status(db, existing)
        return MatchStatusOut(status='queued', match=None)

    req = MatchingRequest(
        account_id=account.id,
        emotion=body.emotion,
        conversation_preference=body.conversationPreference,
        language=body.language,
        timezone_bucket=body.timezoneBucket,
        status=MatchingStatus.queued.value,
        expires_at=datetime.now(timezone.utc) + timedelta(seconds=settings.matching_queue_ttl_seconds),
    )
    db.add(req)
    await db.commit()
    await db.refresh(req)
    await enqueue_request(db, req)

    conv = await get_or_create_conversation_for_request(db, req)
    if conv is not None:
        return await _build_status(db, req)
    return MatchStatusOut(status='queued', match=None)


@router.post('/v1/matching/cancel', status_code=204)
async def cancel_match(
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    existing = (
        await db.execute(
            select(MatchingRequest)
            .where(MatchingRequest.account_id == account.id)
            .where(MatchingRequest.status.in_([MatchingStatus.queued.value, MatchingStatus.searching.value]))
        )
    ).scalar_one_or_none()
    if existing is None:
        return
    existing.status = MatchingStatus.cancelled.value
    await dequeue_request(db, account.id, existing.emotion, existing.language)
    await db.commit()


@router.get('/v1/matching/status', response_model=MatchStatusOut)
async def match_status(
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> MatchStatusOut:
    existing = (
        await db.execute(
            select(MatchingRequest)
            .where(MatchingRequest.account_id == account.id)
            .where(MatchingRequest.status.in_([MatchingStatus.queued.value, MatchingStatus.searching.value, MatchingStatus.matched.value]))
        )
    ).scalar_one_or_none()
    if existing is None:
        return MatchStatusOut(status='idle', match=None)
    return await _build_status(db, existing)


async def _build_status(db: AsyncSession, req: MatchingRequest) -> MatchStatusOut:
    if req.matched_with_account_id is None:
        return MatchStatusOut(status='queued' if req.status in (MatchingStatus.queued.value, MatchingStatus.searching.value) else 'idle', match=None)

    partner_account = (
        await db.execute(select(Account).where(Account.id == req.matched_with_account_id))
    ).scalar_one_or_none()
    if partner_account is None:
        return MatchStatusOut(status='idle', match=None)

    conv = (
        await db.execute(
            select(Conversation)
            .join(ConversationParticipant, ConversationParticipant.conversation_id == Conversation.id)
            .where(ConversationParticipant.account_id == req.account_id)
            .order_by(Conversation.created_at.desc())
        )
    ).scalars().first()
    if conv is None:
        return MatchStatusOut(status='idle', match=None)

    return MatchStatusOut(
        status='matched',
        match=MatchOut(
            id=req.id,
            status=MatchingStatus.matched,
            emotion=req.emotion,
            partner=AnonymousIdentityOut.from_identity(partner_account.identity),
            conversationId=conv.id,
            createdAt=req.created_at,
            expiresAt=conv.expires_at or req.expires_at,
        ),
    )


@router.get('/v1/conversations', response_model=list[ConversationOut])
async def list_conversations(
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[ConversationOut]:
    rows = (
        await db.execute(
            select(Conversation, ConversationParticipant)
            .join(ConversationParticipant, ConversationParticipant.conversation_id == Conversation.id)
            .where(ConversationParticipant.account_id == account.id)
            .order_by(Conversation.created_at.desc())
        )
    ).all()

    out: list[ConversationOut] = []
    for conv, _participant in rows:
        other = (
            await db.execute(
                select(ConversationParticipant, Account)
                .join(Account, Account.id == ConversationParticipant.account_id)
                .where(ConversationParticipant.conversation_id == conv.id)
                .where(ConversationParticipant.account_id != account.id)
            )
        ).first()
        if other is None:
            continue
        _, other_account = other
        last = (
            await db.execute(
                select(Message)
                .where(Message.conversation_id == conv.id)
                .where(Message.deleted_at.is_(None))
                .order_by(Message.created_at.desc())
                .limit(1)
            )
        ).scalars().first()
        out.append(
            ConversationOut(
                id=conv.id,
                type=conv.conversation_type,
                status=ConversationStatus(conv.status),
                partner=AnonymousIdentityOut.from_identity(other_account.identity),
                lastMessage=last.content if last else None,
                updatedAt=last.created_at if last else conv.created_at,
                expiresAt=conv.expires_at,
            )
        )
    return out


@router.get('/v1/conversations/{conversation_id}', response_model=ConversationDetail)
async def get_conversation(
    conversation_id: UUID,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ConversationDetail:
    await _ensure_participant(db, conversation_id, account.id)
    conv = (
        await db.execute(select(Conversation).where(Conversation.id == conversation_id))
    ).scalar_one_or_none()
    if conv is None:
        raise HTTPException(status_code=404, detail='Conversation not found')
    other = (
        await db.execute(
            select(Account)
            .join(ConversationParticipant, ConversationParticipant.account_id == Account.id)
            .where(ConversationParticipant.conversation_id == conversation_id)
            .where(Account.id != account.id)
        )
    ).scalar_one_or_none()
    if other is None:
        raise HTTPException(status_code=404, detail='Partner not found')
    msgs = (
        await db.execute(
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .where(Message.deleted_at.is_(None))
            .order_by(Message.created_at.asc())
        )
    ).scalars().all()
    return ConversationDetail(
        id=conv.id,
        partner=AnonymousIdentityOut.from_identity(other.identity),
        messages=[
            MessageOut(
                id=m.id,
                conversationId=m.conversation_id,
                senderIdentityId=other.identity.id if m.sender_account_id == other.id else account.identity.id,
                content=m.content,
                createdAt=m.created_at,
                status='delivered',
            )
            for m in msgs
        ],
        status=ConversationStatus(conv.status),
        expiresAt=conv.expires_at,
    )


@router.post('/v1/conversations/{conversation_id}/messages', response_model=MessageOut, status_code=201)
async def send_message(
    conversation_id: UUID,
    body: SendMessageRequest,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> MessageOut:
    await _ensure_participant(db, conversation_id, account.id)
    conv = (
        await db.execute(select(Conversation).where(Conversation.id == conversation_id))
    ).scalar_one_or_none()
    if conv is None:
        raise HTTPException(status_code=404, detail='Conversation not found')
    if conv.status != ConversationStatus.active.value:
        raise HTTPException(status_code=400, detail='Conversation is not active')

    mod = moderate_content(body.content)
    if mod.action == 'remove':
        raise HTTPException(status_code=400, detail='This content cannot be sent.')

    msg = Message(
        conversation_id=conversation_id,
        sender_account_id=account.id,
        content=body.content,
        moderation_status='pending' if mod.action == 'hold' else 'safe',
    )
    db.add(msg)
    await db.commit()
    await db.refresh(msg)

    await manager.publish(
        conversation_channel(conversation_id),
        {
            'type': 'message',
            'id': str(msg.id),
            'senderIdentityId': str(account.identity.id),
            'content': msg.content,
            'createdAt': msg.created_at.isoformat(),
        },
    )
    return MessageOut(
        id=msg.id,
        conversationId=msg.conversation_id,
        senderIdentityId=account.identity.id,
        content=msg.content,
        createdAt=msg.created_at,
        status='delivered',
    )


@router.post('/v1/conversations/{conversation_id}/leave', status_code=204)
async def leave_conversation(
    conversation_id: UUID,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    await _set_participant_left(db, conversation_id, account.id)


@router.post('/v1/conversations/{conversation_id}/end', status_code=204)
async def end_conversation(
    conversation_id: UUID,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    await _ensure_participant(db, conversation_id, account.id)
    conv = (
        await db.execute(select(Conversation).where(Conversation.id == conversation_id))
    ).scalar_one_or_none()
    if conv is None:
        return
    conv.status = ConversationStatus.ended.value
    conv.ended_at = datetime.now(timezone.utc)
    await db.commit()
    await manager.publish(
        conversation_channel(conversation_id),
        {'type': 'ended', 'by': str(account.identity.id)},
    )


async def _ensure_participant(db: AsyncSession, conversation_id: UUID, account_id: UUID) -> None:
    part = (
        await db.execute(
            select(ConversationParticipant)
            .where(ConversationParticipant.conversation_id == conversation_id)
            .where(ConversationParticipant.account_id == account_id)
        )
    ).scalar_one_or_none()
    if part is None:
        raise HTTPException(status_code=403, detail='Not a participant')


async def _set_participant_left(db: AsyncSession, conversation_id: UUID, account_id: UUID) -> None:
    part = (
        await db.execute(
            select(ConversationParticipant)
            .where(ConversationParticipant.conversation_id == conversation_id)
            .where(ConversationParticipant.account_id == account_id)
        )
    ).scalar_one_or_none()
    if part is None:
        return
    part.left_at = datetime.now(timezone.utc)
    await db.commit()
    await manager.publish(
        conversation_channel(conversation_id),
        {'type': 'left', 'accountId': str(account_id)},
    )


@router.websocket('/v1/ws/conversations/{conversation_id}')
async def ws_conversation(
    websocket: WebSocket,
    conversation_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Authenticated WebSocket: token is sent as the first JSON frame after connection.

    The token MUST NOT be passed as a URL query parameter — that would expose it
    in proxy logs, browser history, and server-side access logs.  Instead, the
    client connects without credentials and immediately sends:
        {"type": "auth", "token": "<access-jwt>"}
    The server reads this frame (with a 10-second deadline), verifies the JWT,
    confirms the caller is a participant of the conversation, and only then
    begins forwarding events.  Any failure closes the socket with an application
    error code before any data is exchanged.
    """
    # Accept the upgrade so we can receive the auth frame.
    await websocket.accept()

    # ── 1. Read auth frame ────────────────────────────────────────────────
    try:
        frame = await asyncio.wait_for(websocket.receive_json(), timeout=10.0)
    except (asyncio.TimeoutError, Exception):
        await websocket.close(code=4401)
        return

    if not isinstance(frame, dict) or frame.get('type') != 'auth' or not frame.get('token'):
        await websocket.close(code=4401)
        return

    # ── 2. Verify JWT ─────────────────────────────────────────────────────
    try:
        from app.security import decode_token
        payload = decode_token(str(frame['token']), expected_type='access')
    except ValueError:
        await websocket.close(code=4401)
        return
    account_id = UUID(payload['sub'])

    # ── 3. Authorization: confirm participant membership ──────────────────
    part = (
        await db.execute(
            select(ConversationParticipant)
            .where(ConversationParticipant.conversation_id == conversation_id)
            .where(ConversationParticipant.account_id == account_id)
        )
    ).scalar_one_or_none()
    if part is None:
        await websocket.close(code=4403)
        return
    queue = await manager.connect(conversation_channel(conversation_id))
    try:
        while True:
            # Drain outbound events; also accept pings from client.
            try:
                msg = await asyncio.wait_for(queue.get(), timeout=20.0)
                await websocket.send_json(msg)
            except asyncio.TimeoutError:
                await websocket.send_json({'type': 'ping'})
    except WebSocketDisconnect:
        pass
    finally:
        await manager.disconnect(conversation_channel(conversation_id), queue)
