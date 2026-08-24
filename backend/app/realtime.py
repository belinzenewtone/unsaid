"""
WebSocket connection registry. In-process for MVP; replace with Redis pub/sub
when running multiple backend instances.
"""

from __future__ import annotations

import asyncio
from collections import defaultdict
from typing import Any
from uuid import UUID

from app.logging_config import get_logger

log = get_logger(__name__)


class ConnectionManager:
    def __init__(self) -> None:
        self._channels: dict[str, set[asyncio.Queue[dict[str, Any]]]] = defaultdict(set)
        self._lock = asyncio.Lock()

    async def connect(self, channel: str) -> asyncio.Queue[dict[str, Any]]:
        q: asyncio.Queue[dict[str, Any]] = asyncio.Queue(maxsize=128)
        async with self._lock:
            self._channels[channel].add(q)
        return q

    async def disconnect(self, channel: str, q: asyncio.Queue[dict[str, Any]]) -> None:
        async with self._lock:
            if q in self._channels.get(channel, set()):
                self._channels[channel].discard(q)
                if not self._channels[channel]:
                    self._channels.pop(channel, None)

    async def publish(self, channel: str, payload: dict[str, Any]) -> None:
        async with self._lock:
            targets = list(self._channels.get(channel, ()))
        for q in targets:
            try:
                q.put_nowait(payload)
            except asyncio.QueueFull:
                log.warning('websocket_queue_full', channel=channel)


manager = ConnectionManager()


def conversation_channel(conversation_id: UUID) -> str:
    return f'conversation:{conversation_id}'


def match_channel(account_id: UUID) -> str:
    return f'match:{account_id}'
