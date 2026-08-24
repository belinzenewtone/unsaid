"""
Rooms are seeded from a static list. Idempotent - safe to run on every boot.
"""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Room


ROOMS: list[dict[str, str]] = [
    {'slug': 'heavy', 'name': 'Feeling Heavy', 'emoji': '🌧', 'description': 'For the weight you cannot name yet.', 'accent': 'sad'},
    {'slug': 'rant', 'name': 'Need to Rant', 'emoji': '🔥', 'description': 'A safe place to let it out.', 'accent': 'angry'},
    {'slug': 'heartbroken', 'name': 'Heartbroken', 'emoji': '💔', 'description': 'For grief, endings, and slow healing.', 'accent': 'heartbroken'},
    {'slug': 'overwhelmed', 'name': 'Overwhelmed', 'emoji': '😰', 'description': 'Too much, all at once.', 'accent': 'overwhelmed'},
    {'slug': 'lonely', 'name': 'Lonely', 'emoji': '😶', 'description': 'When nobody seems to be around.', 'accent': 'lonely'},
    {'slug': 'wins', 'name': 'Small Wins', 'emoji': '🌱', 'description': 'Tiny victories worth noticing.', 'accent': 'hopeful'},
    {'slug': 'good', 'name': 'Good Things', 'emoji': '☀️', 'description': 'Moments of warmth and gratitude.', 'accent': 'happy'},
    {'slug': 'perspective', 'name': 'Need Perspective', 'emoji': '❓', 'description': 'When you cannot see the whole picture.', 'accent': 'confused'},
    {'slug': 'cant_tell', 'name': "Something I Can't Tell Anyone", 'emoji': '🤐', 'description': 'For secrets that need somewhere to land.', 'accent': 'calm'},
]


async def seed_rooms(db: AsyncSession) -> None:
    existing_slugs = set(
        (await db.execute(select(Room.slug))).scalars().all()
    )
    for r in ROOMS:
        if r['slug'] in existing_slugs:
            continue
        db.add(Room(**r))
    await db.commit()
