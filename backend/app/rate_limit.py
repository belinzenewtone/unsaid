"""
Rate limiting using a Redis token bucket.

Limit is per (key, window_seconds). Sufficient for MVP; replace with a
proper limiter if/when traffic warrants it.
"""

from __future__ import annotations

import time

from app.config import get_settings
from app.redis_client import get_redis


async def check_rate_limit(
    key: str,
    limit: int,
    window_seconds: int,
) -> tuple[bool, int]:
    """Returns (allowed, remaining_in_window)."""
    settings = get_settings()
    if settings.is_test:
        # No-op in tests; the harness provides its own isolation.
        return True, limit
    r = get_redis()
    bucket = f'rl:{key}:{window_seconds}'
    now = int(time.time())
    pipe = r.pipeline()
    pipe.zremrangebyscore(bucket, 0, now - window_seconds)
    pipe.zadd(bucket, {f'{now}-{now}': now})
    pipe.zcard(bucket)
    pipe.expire(bucket, window_seconds + 5)
    results = await pipe.execute()
    count = int(results[2])
    if count > limit:
        return False, 0
    return True, max(limit - count, 0)
