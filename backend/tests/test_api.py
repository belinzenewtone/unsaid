import pytest


@pytest.mark.asyncio
async def test_signup_login_flow(client):
    import uuid
    email = f'u-{uuid.uuid4().hex[:8]}@example.com'
    password = 'correcthorsebatterystaple'

    r = await client.post('/v1/auth/signup', json={'email': email, 'password': password, 'acceptTerms': True})
    assert r.status_code == 200, r.text
    body = r.json()
    assert 'accessToken' in body
    assert body['identity']['displayName']

    r = await client.post('/v1/auth/login', json={'email': email, 'password': password})
    assert r.status_code == 200, r.text

    r = await client.post('/v1/auth/login', json={'email': email, 'password': 'wrong'})
    assert r.status_code == 401


@pytest.mark.asyncio
async def test_signup_weak_password_rejected(client):
    r = await client.post(
        '/v1/auth/signup',
        json={'email': 'weak@example.com', 'password': 'short', 'acceptTerms': True},
    )
    assert r.status_code in (400, 422)


@pytest.mark.asyncio
async def test_signup_duplicate_email(client):
    payload = {'email': 'dup@example.com', 'password': 'correcthorsebatterystaple', 'acceptTerms': True}
    r = await client.post('/v1/auth/signup', json=payload)
    assert r.status_code == 200
    r = await client.post('/v1/auth/signup', json=payload)
    assert r.status_code == 409


@pytest.mark.asyncio
async def test_create_post_requires_auth(client):
    r = await client.post('/v1/posts', json={'content': 'hi', 'emotion': 'sad'})
    assert r.status_code == 401


@pytest.mark.asyncio
async def test_post_create_and_react(client):
    import uuid
    a = await _signup(client, f'a-{uuid.uuid4().hex[:6]}@x.com')
    headers = {'Authorization': f'Bearer {a["accessToken"]}'}

    r = await client.post(
        '/v1/posts',
        json={'content': 'I feel heavy today', 'emotion': 'sad', 'roomId': None},
        headers=headers,
    )
    assert r.status_code == 201, r.text
    post = r.json()
    assert post['moderationStatus'] == 'safe'
    assert post['emotion'] == 'sad'

    r = await client.post(f'/v1/posts/{post["id"]}/reactions', json={'reactionType': 'hear_you'}, headers=headers)
    assert r.status_code == 200
    counts = r.json()['reactionCounts']
    assert counts.get('hear_you') == 1

    # Toggling removes it.
    r = await client.post(f'/v1/posts/{post["id"]}/reactions', json={'reactionType': 'hear_you'}, headers=headers)
    assert r.json()['reactionCounts'].get('hear_you', 0) == 0


@pytest.mark.asyncio
async def test_post_with_pii_flagged(client):
    import uuid
    a = await _signup(client, f'b-{uuid.uuid4().hex[:6]}@x.com')
    headers = {'Authorization': f'Bearer {a["accessToken"]}'}
    r = await client.post(
        '/v1/posts',
        json={'content': 'reach me at test@example.com', 'emotion': 'sad'},
        headers=headers,
    )
    # Should be allowed (warn_pii is not remove); post is created.
    assert r.status_code in (200, 201), r.text


@pytest.mark.asyncio
async def test_post_with_hate_blocked(client):
    import uuid
    a = await _signup(client, f'c-{uuid.uuid4().hex[:6]}@x.com')
    headers = {'Authorization': f'Bearer {a["accessToken"]}'}
    r = await client.post(
        '/v1/posts',
        json={'content': 'go die you worthless person', 'emotion': 'angry'},
        headers=headers,
    )
    assert r.status_code == 400


@pytest.mark.asyncio
async def test_list_rooms(client):
    r = await client.get('/v1/rooms')
    assert r.status_code == 200
    rooms = r.json()
    assert any(rm['slug'] == 'heavy' for rm in rooms)


@pytest.mark.asyncio
async def test_journal_private(client):
    import uuid
    suffix = uuid.uuid4().hex[:6]
    a = await _signup(client, f'j1a-{suffix}@x.com')
    b = await _signup(client, f'j1b-{suffix}@x.com')
    h = {'Authorization': f'Bearer {a["accessToken"]}'}
    r = await client.post('/v1/journal', json={'content': 'private thought', 'emotion': 'calm'}, headers=h)
    assert r.status_code == 201

    # The other user must not be able to see it.
    h2 = {'Authorization': f'Bearer {b["accessToken"]}'}
    r = await client.get('/v1/journal', headers=h2)
    assert r.status_code == 200
    assert r.json() == []


async def _signup(client, email: str):
    r = await client.post(
        '/v1/auth/signup',
        json={'email': email, 'password': 'correcthorsebatterystaple', 'acceptTerms': True},
    )
    return r.json()
