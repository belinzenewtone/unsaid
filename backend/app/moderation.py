"""
Moderation pipeline.

Inputs: text content + context (user trust signals, prior reports).
Outputs: category, confidence, risk level, recommended action.

PII detection is deliberately conservative - false positives are acceptable
because the UI shows a soft warning rather than blocking.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

# PII patterns - intentionally conservative.
_PATTERNS: dict[str, re.Pattern[str]] = {
    'email': re.compile(r'[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}'),
    'phone': re.compile(r'(?:\+?\d{1,3}[\s\-]?)?\(?\d{3}\)?[\s\-]?\d{3}[\s\-]?\d{4}'),
    'url': re.compile(r'https?://[^\s]+', re.I),
    'ipv4': re.compile(r'\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b'),
    'credit_card': re.compile(r'\b(?:\d[ \-]?){13,19}\b'),
    'ssn_like': re.compile(r'\b\d{3}-\d{2}-\d{4}\b'),
}


# Crisis keywords. We do not block, but we add a safety banner and risk score.
_CRISIS_KEYWORDS = [
    'kill myself', 'end my life', 'suicide', 'want to die', 'no reason to live',
    'hurt myself', 'self harm', 'cut myself',
]

_HATE_TERMS = [
    'kill all', 'go die', 'kys',
]

_THREAT_PATTERNS = [
    re.compile(r"\bi[' ]?ll\s+(find|kill|hurt|harm)\s+you", re.I),
    re.compile(r'\bi\s+know\s+where\s+you\s+live', re.I),
]


@dataclass(frozen=True)
class ModerationResult:
    risk_score: int
    has_pii: bool
    pii_categories: list[str]
    has_crisis_language: bool
    has_hate: bool
    has_threat: bool
    action: str  # 'allow' | 'warn_pii' | 'warn_crisis' | 'hold' | 'remove'


def _count_matches(text: str) -> dict[str, int]:
    return {name: len(p.findall(text)) for name, p in _PATTERNS.items()}


def _crisis_hits(text: str) -> int:
    t = text.lower()
    return sum(1 for kw in _CRISIS_KEYWORDS if kw in t)


def _hate_hits(text: str) -> int:
    t = text.lower()
    return sum(1 for kw in _HATE_TERMS if kw in t)


def _threat_hits(text: str) -> int:
    return sum(1 for p in _THREAT_PATTERNS if p.search(text))


def moderate_content(text: str) -> ModerationResult:
    matches = _count_matches(text)
    pii_cats = [name for name, count in matches.items() if count > 0]
    has_pii = bool(pii_cats)

    crisis = _crisis_hits(text) > 0
    hate = _hate_hits(text) > 0
    threat = _threat_hits(text) > 0

    score = 0
    if has_pii:
        score += 20 * len(pii_cats)
    if crisis:
        score += 60
    if hate:
        score += 80
    if threat:
        score += 90
    if len(text) > 5000:
        score += 5

    if threat or hate:
        action = 'remove'
    elif score >= 60:
        action = 'hold'
    elif crisis:
        action = 'warn_crisis'
    elif has_pii:
        action = 'warn_pii'
    else:
        action = 'allow'

    return ModerationResult(
        risk_score=min(score, 100),
        has_pii=has_pii,
        pii_categories=pii_cats,
        has_crisis_language=crisis,
        has_hate=hate,
        has_threat=threat,
        action=action,
    )
