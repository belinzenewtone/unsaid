"""Seed script - creates a few demo accounts, posts, and a conversation for local exploration.

Usage:
    python -m scripts.seed
"""

from __future__ import annotations

import asyncio
import os
import sys
from datetime import datetime, timezone

# Ensure we can import app
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from sqlalchemy import select
from app.db import Base, SessionLocal, engine
from app.models import (
    Account,
    AnonymousIdentity,
    Conversation,
    ConversationParticipant,
    ConversationStatus,
    Message,
    Post,
    Reaction,
    Room,
)
from app.personas import generate_persona
from app.security import hash_password


DEMO_USERS = [
    ('hello@unsaid.test', 'Quiet Harbor #7711', 'I keep telling everyone I am fine, even when I am not.'),
    ('sun@unsaid.test', 'Soft Cedar #2204', 'Today the rain sounded kind. I did not expect that.'),
    ('river@unsaid.test', 'Honest Moon #5832', 'Heartbreak is so slow. It is not the moment, it is the months after.'),
]


async def main() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with SessionLocal() as db:
        # Rooms
        existing_rooms = {r.slug for r in (await db.execute(select(Room))).scalars().all()}
        from app.seed import ROOMS
        for r in ROOMS:
            if r['slug'] in existing_rooms:
                continue
            db.add(Room(**r))
        await db.commit()

        for email, persona, content in DEMO_USERS:
            existing = (await db.execute(select(Account).where(Account.email == email))).scalar_one_or_none()
            if existing is not None:
                continue
            name, seed = generate_persona()
            # Use a stable name
            a = Account(email=email, password_hash=hash_password('correcthorsebatterystaple'), is_admin=email == 'hello@unsaid.test')
            db.add(a)
            await db.flush()
            ident = AnonymousIdentity(account_id=a.id, display_name=persona, avatar_seed=seed, is_temporary=False)
            db.add(ident)
            await db.flush()
            db.add(Post(identity_id=ident.id, content=content, emotion='sad', moderation_status='safe', risk_score=0))
        await db.commit()
    print('Seed complete. Demo accounts use password: correcthorsebatterystaple')
    print('Admin: hello@unsaid.test')


if __name__ == '__main__':
    asyncio.run(main())
