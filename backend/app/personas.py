"""
Anonymous persona generation.

Personas use controlled vocabularies to keep names calm, neutral, and
non-identifiable. Generation is deterministic from a seed so the same
identity always renders the same avatar/persona.
"""

import random
import re

ADJECTIVES = [
    'Quiet', 'Soft', 'Gentle', 'Calm', 'Brave', 'Tender', 'Steady',
    'Honest', 'Open', 'Wandering', 'Patient', 'Warm', 'Hopeful', 'Grounded',
    'Curious', 'Kind', 'Thoughtful', 'Mindful', 'Humble', 'Starlit', 'Distant',
    'Composed', 'Earnest', 'Quietly', 'Honestly', 'Softly',
]

NOUNS = [
    'Moon', 'River', 'Forest', 'Mountain', 'Ocean', 'Cloud', 'Field', 'Star',
    'Meadow', 'Harbor', 'Lighthouse', 'Willow', 'Cedar', 'Pine', 'Glen',
    'Sunrise', 'Sunset', 'Dawn', 'Dusk', 'Sky', 'Rain', 'Snow', 'Brook',
    'Valley', 'Garden', 'Lantern', 'Compass', 'Stone', 'Tide', 'Breeze',
]

# Disallow personas that look like impersonation or contain brand names.
_DISALLOWED_PATTERNS = [
    re.compile(r'admin', re.I),
    re.compile(r'staff', re.I),
    re.compile(r'mod', re.I),
    re.compile(r'unsaid', re.I),
    re.compile(r'support', re.I),
    re.compile(r'help', re.I),
    re.compile(r'official', re.I),
]


def is_safe_persona(name: str) -> bool:
    return not any(p.search(name) for p in _DISALLOWED_PATTERNS)


def generate_persona(seed: int | None = None) -> tuple[str, str]:
    rng = random.Random(seed)
    for _ in range(50):
        adj = rng.choice(ADJECTIVES)
        noun = rng.choice(NOUNS)
        number = rng.randint(1000, 9999)
        name = f'{adj} {noun} #{number}'
        if is_safe_persona(name):
            avatar_seed = f'{adj.lower()}-{noun.lower()}-{number}'
            return name, avatar_seed
    # Fallback: should never happen with current vocabularies.
    return 'Quiet Friend #0001', 'quiet-friend-0001'


def persona_from_string(s: str) -> str:
    """Avatar seed: stable hash from a UUID-like string."""
    import hashlib
    h = hashlib.sha256(s.encode('utf-8')).hexdigest()[:10]
    return h
