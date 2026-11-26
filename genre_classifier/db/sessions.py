"""
Модуль для работы с пользовательскими сессиями в Redis.
Сессия хранит данные пользователя (id, role, username) по ключу session:{session_id}.
"""

import json
import uuid
from typing import Optional

from db.redis import redis_client


SESSION_PREFIX = "session:"
SESSION_TTL = 60 * 60 * 24 * 7  # 7 дней в секундах


async def create_session(user_id: int, role: str, username: str) -> str:
    """Создаёт новую сессию в Redis и возвращает её ID."""
    session_id = uuid.uuid4().hex
    key = f"{SESSION_PREFIX}{session_id}"

    data = {"user_id": user_id, "role": role, "username": username}
    await redis_client.setex(key, SESSION_TTL, json.dumps(data))

    return session_id


async def get_session(session_id: str) -> Optional[dict]:
    """Читает данные сессии из Redis. Возвращает dict или None."""
    key = f"{SESSION_PREFIX}{session_id}"
    raw = await redis_client.get(key)

    if not raw:
        return None

    return json.loads(raw)


async def delete_session(session_id: str) -> None:
    """Удаляет сессию из Redis."""
    key = f"{SESSION_PREFIX}{session_id}"
    await redis_client.delete(key)