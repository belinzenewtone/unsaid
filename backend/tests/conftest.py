"""Shared pytest fixtures."""

from __future__ import annotations

import os

os.environ.setdefault('ENVIRONMENT', 'test')
os.environ.setdefault('DATABASE_URL', 'sqlite+aiosqlite:///:memory:')
os.environ.setdefault('JWT_SECRET', 'test-secret-please-change-in-production-32-chars')

import asyncio
from typing import AsyncGenerator

import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import get_settings
from app.db import Base, get_db
from app.main import app
from app.redis_client import get_redis
from app.seed import seed_rooms


settings = get_settings()
test_engine = create_async_engine(settings.database_url, future=True)
TestSessionLocal = async_sessionmaker(test_engine, class_=AsyncSession, expire_on_commit=False)


@pytest_asyncio.fixture(autouse=True)
async def _setup_db():
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with TestSessionLocal() as session:
        await seed_rooms(session)
    yield
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture
async def db_session() -> AsyncGenerator[AsyncSession, None]:
    async with TestSessionLocal() as session:
        yield session


@pytest_asyncio.fixture
async def client() -> AsyncGenerator[AsyncClient, None]:
    async def _override_db():
        async with TestSessionLocal() as session:
            yield session

    app.dependency_overrides[get_db] = _override_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url='http://test') as ac:
        yield ac
    app.dependency_overrides.clear()


@pytest_asyncio.fixture
async def two_users(client: AsyncClient):
    """Create two users and return their auth payloads."""
    import uuid
    suffix = uuid.uuid4().hex[:8]
    a_email = f'userA-{suffix}@example.com'
    b_email = f'userB-{suffix}@example.com'
    password = 'correcthorsebatterystaple'

    a = await client.post('/v1/auth/signup', json={'email': a_email, 'password': password, 'acceptTerms': True})
    assert a.status_code == 200, a.text
    b = await client.post('/v1/auth/signup', json={'email': b_email, 'password': password, 'acceptTerms': True})
    assert b.status_code == 200, b.text
    return a.json(), b.json()
