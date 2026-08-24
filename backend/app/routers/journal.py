from __future__ import annotations

from datetime import datetime, timezone
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.deps import get_current_account
from app.db import get_db
from app.models import Account, JournalEntry
from app.schemas import (
    JournalCreate,
    JournalInsights,
    JournalOut,
    JournalReflect,
    JournalUpdate,
)

router = APIRouter(prefix='/v1/journal', tags=['journal'])


@router.get('', response_model=list[JournalOut])
async def list_entries(
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[JournalOut]:
    rows = (
        await db.execute(
            select(JournalEntry)
            .where(JournalEntry.account_id == account.id)
            .where(JournalEntry.deleted_at.is_(None))
            .order_by(JournalEntry.created_at.desc())
        )
    ).scalars().all()
    return [
        JournalOut(id=r.id, content=r.content, emotion=r.emotion, createdAt=r.created_at, updatedAt=r.updated_at)
        for r in rows
    ]


@router.post('', response_model=JournalOut, status_code=201)
async def create_entry(
    body: JournalCreate,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> JournalOut:
    entry = JournalEntry(account_id=account.id, content=body.content, emotion=body.emotion)
    db.add(entry)
    await db.commit()
    await db.refresh(entry)
    return JournalOut(id=entry.id, content=entry.content, emotion=entry.emotion, createdAt=entry.created_at, updatedAt=entry.updated_at)


@router.patch('/{entry_id}', response_model=JournalOut)
async def update_entry(
    entry_id: UUID,
    body: JournalUpdate,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> JournalOut:
    entry = (
        await db.execute(
            select(JournalEntry)
            .where(JournalEntry.id == entry_id)
            .where(JournalEntry.account_id == account.id)
            .where(JournalEntry.deleted_at.is_(None))
        )
    ).scalar_one_or_none()
    if entry is None:
        raise HTTPException(status_code=404, detail='Entry not found')
    if body.content is not None:
        entry.content = body.content
    if body.emotion is not None:
        entry.emotion = body.emotion
    entry.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return JournalOut(id=entry.id, content=entry.content, emotion=entry.emotion, createdAt=entry.created_at, updatedAt=entry.updated_at)


@router.delete('/{entry_id}', status_code=204)
async def delete_entry(
    entry_id: UUID,
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    entry = (
        await db.execute(
            select(JournalEntry)
            .where(JournalEntry.id == entry_id)
            .where(JournalEntry.account_id == account.id)
        )
    ).scalar_one_or_none()
    if entry is None:
        return
    entry.deleted_at = datetime.now(timezone.utc)
    await db.commit()


@router.get('/insights', response_model=JournalInsights)
async def insights(
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> JournalInsights:
    week_ago = datetime.now(timezone.utc).timestamp() - 7 * 86400
    rows = (
        await db.execute(
            select(JournalEntry.emotion, func.count(JournalEntry.id))
            .where(JournalEntry.account_id == account.id)
            .where(JournalEntry.deleted_at.is_(None))
            .group_by(JournalEntry.emotion)
        )
    ).all()
    total = sum(c for _, c in rows)
    dominant = max(rows, key=lambda r: r[1])[0] if rows else None
    entries_this_week = (
        await db.execute(
            select(func.count(JournalEntry.id))
            .where(JournalEntry.account_id == account.id)
            .where(JournalEntry.deleted_at.is_(None))
            .where(JournalEntry.created_at >= datetime.fromtimestamp(week_ago, tz=timezone.utc))
        )
    ).scalar_one()
    suggestion = None
    if entries_this_week >= 3 and dominant:
        suggestion = f"You've written about feeling {dominant} several times this week."
    elif entries_this_week == 0:
        suggestion = 'A small note to yourself is enough to start.'
    return JournalInsights(dominantEmotion=dominant, entriesThisWeek=entries_this_week, suggestion=suggestion)


@router.post('/reflect', response_model=JournalReflect)
async def reflect(
    account: Annotated[Account, Depends(get_current_account)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> JournalReflect:
    """AI reflection stub. Real implementation calls OpenAI with anonymized context."""
    rows = (
        await db.execute(
            select(JournalEntry)
            .where(JournalEntry.account_id == account.id)
            .where(JournalEntry.deleted_at.is_(None))
            .order_by(JournalEntry.created_at.desc())
            .limit(10)
        )
    ).scalars().all()
    if not rows:
        return JournalReflect(reflection="Write a few entries, and I'll help you notice the themes — without ever sharing your words with anyone.")
    emotions = [r.emotion for r in rows if r.emotion]
    if emotions:
        from collections import Counter
        most_common = Counter(emotions).most_common(1)[0][0]
        return JournalReflect(
            reflection=(
                f"You've been writing mostly about feeling {most_common} lately. "
                f"Sometimes naming the pattern is the first step to shifting it. "
                f"Would you like a gentle prompt to explore this further?"
            )
        )
    return JournalReflect(reflection="Your entries carry a quiet honesty. Keep going at your own pace.")
