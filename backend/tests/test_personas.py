from app.personas import ADJECTIVES, NOUNS, generate_persona, is_safe_persona, persona_from_string


def test_persona_format():
    name, seed = generate_persona()
    parts = name.split(' ')
    assert len(parts) == 3
    assert parts[0] in ADJECTIVES
    assert parts[1] in NOUNS
    assert '#' in parts[2]
    assert 1000 <= int(parts[2][1:]) <= 9999
    assert len(seed) > 4


def test_persona_deterministic():
    a = generate_persona(seed=42)
    b = generate_persona(seed=42)
    assert a == b


def test_safe_persona_rejects_impersonation():
    assert is_safe_persona('Admin Helper') is False
    assert is_safe_persona('Quiet Moon #1234') is True


def test_persona_from_string_stable():
    assert persona_from_string('abc') == persona_from_string('abc')
    assert persona_from_string('abc') != persona_from_string('def')
