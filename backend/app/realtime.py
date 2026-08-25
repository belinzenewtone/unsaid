"""
WebSocket connection manager backed by Redis pub/sub.

Each subscriber gets its own asyncio.Queue fed by a background reader task that
listens on a Redis pub/sub channel.  Publishing goes directly to Redis, so
events reach every backend instance — not just the one that received the HTTP
request that triggered the publish.
"""

from __future__ import annotations

import asyncio
import json
from typing import Any
from uuid import UUID

from app.logging_config import get_logger
from app.redis_client import get_redis

log = get_logger(__name__)


class ConnectionManager:
    """Redis-backed pub/sub fan-out for WebSocket connections.

    Interface is identical to the previous in-process implementation so call
    sites in routers do not need to change.
    """

    def __init__(self) -> None:
        # Maps each subscriber's Queue to its (pubsub_obj, reader_task) pair
        # so disconnect() can cancel cleanly.
        self._connections: dict[asyncio.Queue[dict[str, Any]], tuple[Any, asyncio.Task[None]]] = {}

    async def connect(self, channel: str) -> asyncio.Queue[dict[str, Any]]:
        """Subscribe to *channel* and return a queue that receives its events."""
        q: asyncio.Queue[dict[str, Any]] = asyncio.Queue(maxsize=128)
        r = get_redis()
        pubsub = r.pubsub()
        await pubsub.subscribe(channel)
        task = asyncio.create_task(
            self._drain(pubsub, q, channel),
            name=f'ws-reader:{channel}',
        )
        self._connections[q] = (pubsub, task)
        return q

    async def disconnect(self, channel: str, q: asyncio.Queue[dict[str, Any]]) -> None:
        """Unsubscribe the given queue from *channel* and clean up."""
        entry = self._connections.pop(q, None)
        if entry is None:
            return
        pubsub, task = entry
        task.cancel()
        try:
            await asyncio.shield(asyncio.wait_for(task, timeout=2.0))
        except (asyncio.CancelledError, asyncio.TimeoutError, Exception):
            pass
        try:
            await pubsub.unsubscribe(channel)
            await pubsub.aclose()
        except Exception:
            log.warning('pubsub_close_error', channel=channel)

    async def publish(self, channel: str, payload: dict[str, Any]) -> None:
        """Publish *payload* to all subscribers of *channel* across all instances."""
        try:
            r = get_redis()
            await r.publish(channel, json.dumps(payload))
        except Exception:
            log.warning('redis_publish_error', channel=channel)

    # ─── internal ───────────────────────────────────────────────────────────

    async def _drain(
        self,
        pubsub: Any,
        q: asyncio.Queue[dict[str, Any]],
        channel: str,
    ) -> None:
        """Background task: read messages from the pubsub and put them on *q*."""
        try:
            async for message in pubsub.listen():
                if message.get('type') != 'message':
                    continue
                try:
                    payload = json.loads(message['data'])
                except (json.JSONDecodeError, KeyError):
                    log.warning('ws_bad_json', channel=channel)
                    continue
                try:
                    q.put_nowait(payload)
                except asyncio.QueueFull:
                    log.warning('ws_queue_full', channel=channel)
        except asyncio.CancelledError:
            pass
        except Exception as exc:
            log.warning('ws_reader_error', channel=channel, error=str(exc))


manager = ConnectionManager()


def conversation_channel(conversation_id: UUID) -> str:
    return f'conversation:{conversation_id}'


def match_channel(account_id: UUID) -> str:
    return f'match:{account_id}'
