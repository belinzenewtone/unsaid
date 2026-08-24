from app.moderation import moderate_content


def test_moderation_clean_text():
    r = moderate_content("I'm having a hard day but I'm okay.")
    assert r.action == 'allow'
    assert r.risk_score == 0
    assert r.has_pii is False


def test_moderation_pii_detected():
    r = moderate_content('You can email me at test@example.com or text 555-123-4567')
    assert r.has_pii is True
    assert 'email' in r.pii_categories
    assert 'phone' in r.pii_categories
    assert r.action in ('warn_pii', 'warn_crisis')


def test_moderation_crisis_detected():
    r = moderate_content("I want to die, I can't keep going")
    assert r.has_crisis_language is True
    assert r.action in ('warn_crisis', 'hold')


def test_moderation_hate_blocks():
    r = moderate_content('go die you loser')
    assert r.has_hate is True
    assert r.action == 'remove'


def test_moderation_url_detected():
    r = moderate_content('check this https://example.com out')
    assert 'url' in r.pii_categories
