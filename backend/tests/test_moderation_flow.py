import pytest


@pytest.mark.asyncio
async def test_report_and_moderation_queue(client):
    import uuid
    from sqlalchemy import update
    from app.db import get_db

    a = await _signup(client, f'r-{uuid.uuid4().hex[:6]}@x.com')
    h = {'Authorization': f'Bearer {a["accessToken"]}'}
    post = await client.post(
        '/v1/posts',
        json={'content': 'Hello there.', 'emotion': 'hopeful'},
        headers=h,
    )
    assert post.status_code == 201
    pid = post.json()['id']

    rep = await _signup(client, f'rr-{uuid.uuid4().hex[:6]}@x.com')
    rh = {'Authorization': f'Bearer {rep["accessToken"]}'}
    r = await client.post(
        '/v1/reports',
        json={'targetType': 'post', 'targetId': pid, 'reason': 'spam'},
        headers=rh,
    )
    assert r.status_code == 201

    # Promote the reporter to admin via direct DB write to test admin endpoints.
    # Use the dependency-overridden session.
    async for session in get_db().__aiter__() if False else _get_session():
        await session.execute(
            update(__import__('app.models', fromlist=['Account']).Account)
            .where(__import__('app.models', fromlist=['Account']).Account.id == __import__('uuid').UUID(rep['account']['id']))
            .values(is_admin=True)
        )
        await session.commit()

    r = await client.get('/admin/overview', headers=rh)
    assert r.status_code == 200
    assert r.json()['openReports'] >= 1

    r = await client.get('/admin/reports?status_filter=open', headers=rh)
    assert r.status_code == 200
    items = r.json()['items']
    assert any(it['targetId'] == pid for it in items)


async def _get_session():
    """Re-import TestSessionLocal lazily so the test engine is used."""
    from tests.conftest import TestSessionLocal
    async with TestSessionLocal() as session:
        yield session


async def _signup(client, email: str):
    r = await client.post(
        '/v1/auth/signup',
        json={'email': email, 'password': 'correcthorsebatterystaple', 'acceptTerms': True},
    )
    return r.json()
