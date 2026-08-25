from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.deps import get_current_account, get_current_identity
from app.db import get_db
from app.models import (
    Account,
    AnonymousIdentity,
    Block,
    Post,
    Reaction,
    Reply,
    Room,
)
from app.moderation import moderate_content
from app.notifications import notify_reply
from app.rate_limit import check_rate_limit
from app.realtime import manager
from app.schemas import (
    AnonymousIdentityOut,
    CreatePostRequest,
    PostOut,
    ReactionRequest,
    ReactionResponse,
    ReplyCreate,
    ReplyOut,
    RoomOut,
    UpdatePostRequest,
)

router = APIRouter(tags=['community'])


def _serialize_post(
    post: Post,
    identity: AnonymousIdentity,
    reaction_counts: dict[str, int],
    reply_count: int,
    viewer_reactions: list[str],
) -> PostOut:
    return PostOut(
        id=post.id,
        identity=AnonymousIdentityOut.from_identity(identity),
        content=post.content,
        emotion=post.emotion,
        roomId=post.room_id,
        visibility=post.visibility,
        moderationStatus=post.moderation_status,
        createdAt=post.created_at,
        editedAt=post.updated_at,
        reactionCounts=reaction_counts,
        replyCount=reply_count,
        viewerReactions=viewer_reactions,
    )


@router.get('/v1/rooms', response_model=list[RoomOut])
async def list_rooms(db: Annotated[AsyncSession, Depends(get_db)]) -> list[RoomOut]:
    rows = (await db.execute(select(Room).order_by(Room.slug))).scalars().all()
    counts_rows = (
        await db.execute(
            select(Post.room_id, func.count(Post.id))
            .where(Post.room_id.is_not(None))
            .where(Post.deleted_at.is_(None))
            .where(Post.moderation_status == 'safe')
            .group_by(Post.room_id)
        )
    ).all()
    counts = {r[0]: r[1] for r in counts_rows}
    return [
        RoomOut(
            id=r.id, slug=r.slug, name=r.name, emoji=r.emoji, description=r.description, postCount=counts.get(r.id, 0)
        )
        for r in rows
    ]


@router.get('/v1/posts')
async def list_posts(
    db: Annotated[AsyncSession, Depends(get_db)],
    account: Annotated[Account, Depends(get_current_account)],
    cursor: str | None = None,
    roomId: UUID | None = None,
    emotion: str | None = None,
    feed: str = 'latest',
    limit: int = Query(20, ge=1, le=50),
) -> dict:
    # Cursor: base64("<created_at_iso>|<id>")
    stmt = select(Post).where(Post.deleted_at.is_(None)).where(Post.moderation_status == 'safe')

    # Filter posts from accounts the viewer has blocked.
    blocked_account_ids = (
        await db.execute(select(Block.blocked_account_id).where(Block.account_id == account.id))
    ).scalars().all()
    if blocked_account_ids:
        blocked_identity_ids = (
            await db.execute(
                select(AnonymousIdentity.id).where(AnonymousIdentity.account_id.in_(blocked_account_ids))
            )
        ).scalars().all()
        if blocked_identity_ids:
            stmt = stmt.where(Post.identity_id.not_in(blocked_identity_ids))

    if roomId:
        stmt = stmt.where(Post.room_id == roomId)
    if emotion:
        stmt = stmt.where(Post.emotion == emotion)
    if feed == 'personal':
        # naive personalization: prioritize posts from same emotion as user activity.
        # For MVP, return chronological - real personalization lives in a worker.
        pass
    if cursor:
        try:
            from base64 import urlsafe_b64decode
            decoded = urlsafe_b64decode(cursor.encode()).decode()
            ts_str, post_id = decoded.split('|', 1)
            from datetime import datetime
            ts = datetime.fromisoformat(ts_str)
            stmt = stmt.where(
                (Post.created_at < ts) | ((Post.created_at == ts) & (Post.id < UUID(post_id)))
            )
        except Exception:
            pass
    stmt = stmt.order_by(Post.created_at.desc(), Post.id.desc()).limit(limit + 1)
    rows = (await db.execute(stmt)).scalars().all()
    has_more = len(rows) > limit
    rows = rows[:limit]

    if not rows:
        return {'items': [], 'nextCursor': None, 'hasMore': False}

    post_ids = [p.id for p in rows]
    identity_ids = list({p.identity_id for p in rows})

    identities = (
        await db.execute(select(AnonymousIdentity).where(AnonymousIdentity.id.in_(identity_ids)))
    ).scalars().all()
    id_map = {i.id: i for i in identities}

    rc_rows = (
        await db.execute(
            select(Reaction.post_id, Reaction.reaction_type, func.count(Reaction.id))
            .where(Reaction.post_id.in_(post_ids))
            .group_by(Reaction.post_id, Reaction.reaction_type)
        )
    ).all()
    counts: dict[UUID, dict[str, int]] = {pid: {} for pid in post_ids}
    for pid, rt, c in rc_rows:
        counts[pid][rt] = c

    reply_rows = (
        await db.execute(
            select(Reply.post_id, func.count(Reply.id))
            .where(Reply.post_id.in_(post_ids))
            .where(Reply.deleted_at.is_(None))
            .group_by(Reply.post_id)
        )
    ).all()
    reply_counts = {pid: c for pid, c in reply_rows}

    viewer_rows = (
        await db.execute(
            select(Reaction.post_id, Reaction.reaction_type)
            .where(Reaction.post_id.in_(post_ids))
            .where(Reaction.identity_id == account.identity.id)
        )
    ).all()
    viewer_map: dict[UUID, list[str]] = {pid: [] for pid in post_ids}
    for pid, rt in viewer_rows:
        viewer_map[pid].append(rt)

    items = []
    for p in rows:
        items.append(
            _serialize_post(
                p,
                id_map[p.identity_id],
                counts.get(p.id, {}),
                reply_counts.get(p.id, 0),
                viewer_map.get(p.id, []),
            ).model_dump(by_alias=True)
        )

    next_cursor = None
    if has_more and rows:
        from base64 import urlsafe_b64encode
        last = rows[-1]
        next_cursor = urlsafe_b64encode(f'{last.created_at.isoformat()}|{last.id}'.encode()).decode()

    return {'items': items, 'nextCursor': next_cursor, 'hasMore': has_more}


@router.get('/v1/posts/{post_id}', response_model=PostOut)
async def get_post(
    post_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    account: Annotated[Account, Depends(get_current_account)],
) -> PostOut:
    post = (
        await db.execute(select(Post).where(Post.id == post_id).where(Post.deleted_at.is_(None)))
    ).scalar_one_or_none()
    if post is None:
        raise HTTPException(status_code=404, detail='Post not found')
    identity = (
        await db.execute(select(AnonymousIdentity).where(AnonymousIdentity.id == post.identity_id))
    ).scalar_one()
    rc_rows = (
        await db.execute(
            select(Reaction.reaction_type, func.count(Reaction.id))
            .where(Reaction.post_id == post_id)
            .group_by(Reaction.reaction_type)
        )
    ).all()
    reaction_counts = {rt: c for rt, c in rc_rows}
    reply_count = (
        await db.execute(
            select(func.count(Reply.id)).where(Reply.post_id == post_id).where(Reply.deleted_at.is_(None))
        )
    ).scalar_one()
    viewer_rows = (
        await db.execute(
            select(Reaction.reaction_type)
            .where(Reaction.post_id == post_id)
            .where(Reaction.identity_id == account.identity.id)
        )
    ).scalars().all()
    return _serialize_post(post, identity, reaction_counts, reply_count, list(viewer_rows))


@router.post('/v1/posts', response_model=PostOut, status_code=201)
async def create_post(
    body: CreatePostRequest,
    account: Annotated[Account, Depends(get_current_account)],
    identity: Annotated[AnonymousIdentity, Depends(get_current_identity)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> PostOut:
    ok, _ = await check_rate_limit(f'post:{account.id}', limit=10, window_seconds=3600)
    if not ok:
        raise HTTPException(status_code=429, detail='You are posting a little too quickly. Take a breath.')

    mod = moderate_content(body.content)
    if mod.action == 'remove':
        raise HTTPException(status_code=400, detail='This content cannot be posted.')

    # warn_pii: content likely contains personal information — hold for review.
    # warn_crisis: publish immediately but flag so clients can show safety resources.
    # hold: explicit review queue.
    if mod.action in ('hold', 'warn_pii'):
        moderation_status = 'pending'
    else:
        moderation_status = 'safe'

    post = Post(
        identity_id=identity.id,
        content=body.content,
        emotion=body.emotion,
        room_id=body.roomId,
        visibility=body.visibility,
        moderation_status=moderation_status,
        risk_score=mod.risk_score,
    )
    db.add(post)
    await db.commit()
    await db.refresh(post)

    out = _serialize_post(post, identity, {}, 0, [])
    # Surface crisis language metadata so the client can display a safety banner.
    if mod.has_crisis_language:
        return out.model_dump(by_alias=True) | {'safetyNote': 'crisis_language_detected'}
    return out


@router.patch('/v1/posts/{post_id}', response_model=PostOut)
async def update_post(
    post_id: UUID,
    body: UpdatePostRequest,
    account: Annotated[Account, Depends(get_current_account)],
    identity: Annotated[AnonymousIdentity, Depends(get_current_identity)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> PostOut:
    post = (
        await db.execute(select(Post).where(Post.id == post_id).where(Post.deleted_at.is_(None)))
    ).scalar_one_or_none()
    if post is None or post.identity_id != identity.id:
        raise HTTPException(status_code=404, detail='Post not found')
    if body.content is not None:
        mod = moderate_content(body.content)
        if mod.action == 'remove':
            raise HTTPException(status_code=400, detail='This content cannot be posted.')
        post.content = body.content
        post.moderation_status = 'pending' if mod.action == 'hold' else 'safe'
        post.risk_score = mod.risk_score
    if body.emotion is not None:
        post.emotion = body.emotion
    if body.roomId is not None:
        post.room_id = body.roomId
    if body.visibility is not None:
        post.visibility = body.visibility
    from datetime import datetime, timezone
    post.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return _serialize_post(post, identity, {}, 0, [])


@router.delete('/v1/posts/{post_id}', status_code=204)
async def delete_post(
    post_id: UUID,
    identity: Annotated[AnonymousIdentity, Depends(get_current_identity)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    post = (
        await db.execute(select(Post).where(Post.id == post_id))
    ).scalar_one_or_none()
    if post is None or post.identity_id != identity.id:
        raise HTTPException(status_code=404, detail='Post not found')
    from datetime import datetime, timezone
    post.deleted_at = datetime.now(timezone.utc)
    await db.commit()


@router.post('/v1/posts/{post_id}/hide', status_code=204)
async def hide_post(
    post_id: UUID,
    identity: Annotated[AnonymousIdentity, Depends(get_current_identity)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    post = (
        await db.execute(select(Post).where(Post.id == post_id))
    ).scalar_one_or_none()
    if post is None or post.identity_id != identity.id:
        raise HTTPException(status_code=404, detail='Post not found')
    post.hidden_by_viewer = True
    await db.commit()


@router.get('/v1/posts/{post_id}/replies', response_model=list[ReplyOut])
async def list_replies(
    post_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[ReplyOut]:
    rows = (
        await db.execute(
            select(Reply).where(Reply.post_id == post_id).where(Reply.deleted_at.is_(None)).order_by(Reply.created_at.asc())
        )
    ).scalars().all()
    identity_ids = list({r.identity_id for r in rows})
    identities = (
        await db.execute(select(AnonymousIdentity).where(AnonymousIdentity.id.in_(identity_ids))) if identity_ids else None
    )
    id_map = {i.id: i for i in (identities.scalars().all() if identities else [])}
    return [
        ReplyOut(
            id=r.id,
            postId=r.post_id,
            identity=AnonymousIdentityOut.from_identity(id_map[r.identity_id]),
            content=r.content,
            createdAt=r.created_at,
            moderationStatus=r.moderation_status,
        )
        for r in rows
    ]


@router.post('/v1/posts/{post_id}/replies', response_model=ReplyOut, status_code=201)
async def create_reply(
    post_id: UUID,
    body: ReplyCreate,
    account: Annotated[Account, Depends(get_current_account)],
    identity: Annotated[AnonymousIdentity, Depends(get_current_identity)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ReplyOut:
    ok, _ = await check_rate_limit(f'reply:{account.id}', limit=30, window_seconds=3600)
    if not ok:
        raise HTTPException(status_code=429, detail='Slow down a little.')
    post = (
        await db.execute(select(Post).where(Post.id == post_id).where(Post.deleted_at.is_(None)))
    ).scalar_one_or_none()
    if post is None:
        raise HTTPException(status_code=404, detail='Post not found')
    mod = moderate_content(body.content)
    if mod.action == 'remove':
        raise HTTPException(status_code=400, detail='This content cannot be posted.')
    reply = Reply(
        post_id=post_id,
        identity_id=identity.id,
        content=body.content,
        moderation_status='pending' if mod.action in ('hold', 'warn_pii') else 'safe',
        risk_score=mod.risk_score,
    )
    db.add(reply)

    # Notify the post author — privacy-safe wording, skip self-replies.
    post_identity = (
        await db.execute(select(AnonymousIdentity).where(AnonymousIdentity.id == post.identity_id))
    ).scalar_one_or_none()
    if post_identity is not None and post_identity.account_id != account.id:
        await notify_reply(db, post_author_account_id=post_identity.account_id, post_id=post_id)

    await db.commit()
    await db.refresh(reply)
    return ReplyOut(
        id=reply.id,
        postId=reply.post_id,
        identity=AnonymousIdentityOut.from_identity(identity),
        content=reply.content,
        createdAt=reply.created_at,
        moderationStatus=reply.moderation_status,
    )


@router.post('/v1/posts/{post_id}/reactions', response_model=ReactionResponse)
async def toggle_reaction(
    post_id: UUID,
    body: ReactionRequest,
    identity: Annotated[AnonymousIdentity, Depends(get_current_identity)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ReactionResponse:
    post = (
        await db.execute(select(Post).where(Post.id == post_id).where(Post.deleted_at.is_(None)))
    ).scalar_one_or_none()
    if post is None:
        raise HTTPException(status_code=404, detail='Post not found')

    existing = (
        await db.execute(
            select(Reaction)
            .where(Reaction.post_id == post_id)
            .where(Reaction.identity_id == identity.id)
            .where(Reaction.reaction_type == body.reactionType)
        )
    ).scalar_one_or_none()
    if existing is not None:
        await db.delete(existing)
    else:
        db.add(Reaction(post_id=post_id, identity_id=identity.id, reaction_type=body.reactionType))
    await db.commit()

    rows = (
        await db.execute(
            select(Reaction.reaction_type, func.count(Reaction.id))
            .where(Reaction.post_id == post_id)
            .group_by(Reaction.reaction_type)
        )
    ).all()
    return ReactionResponse(reactionCounts={rt: c for rt, c in rows})
