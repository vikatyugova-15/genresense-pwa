# api/routers/feed.py
import json
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, Cookie
from sqlalchemy import select, func, text
from sqlalchemy.ext.asyncio import AsyncSession

from api.deps import get_current_user_optional
from db.session import get_db
from db.redis import redis_client
from models import Genre, Like
from schemas import GenreOut


router = APIRouter(prefix="/api/feed", tags=["feed"])

FEED_SIZE = 100  # размер ленты в Redis


async def _likes_count(db: AsyncSession, genre_id: int) -> int:
    stmt = select(func.count(Like.id)).where(Like.genre_id == genre_id)
    result = await db.execute(stmt)
    return result.scalar() or 0


async def _is_liked(db: AsyncSession, genre_id: int, user_id: Optional[int]) -> bool:
    if user_id is None:
        return False
    stmt = (
        select(Like)
        .where(Like.genre_id == genre_id, Like.user_id == user_id)
        .limit(1)
    )
    result = await db.execute(stmt)
    return result.scalar_one_or_none() is not None


async def _to_genre_out(db: AsyncSession, genre: Genre, user_id: Optional[int]) -> GenreOut:
    out = GenreOut.model_validate(genre)
    out.likes_count = await _likes_count(db, genre.id)
    out.is_liked = await _is_liked(db, genre.id, user_id)
    out.is_mine = (genre.creator_id == user_id) if user_id is not None else False
    return out


async def _get_or_create_feed(redis_key: str, db: AsyncSession) -> list[int]:
    """
    Возвращает список из FEED_SIZE случайных неповторяющихся ID опубликованных жанров.
    Если в Redis уже есть — читаем оттуда, иначе генерируем и сохраняем.
    """
    ids_json = await redis_client.get(f"{redis_key}:ids")
    if ids_json:
        return json.loads(ids_json)

    # Генерируем 100 случайных ID через SQL (ORDER BY RANDOM() — PostgreSQL)
    stmt = text(
        "SELECT id FROM genres WHERE status = 'published' ORDER BY RANDOM() LIMIT :limit"
    ).bindparams(limit=FEED_SIZE)
    result = await db.execute(stmt)
    ids = [row[0] for row in result.fetchall()]

    if not ids:
        return []

    # Сохраняем в Redis с TTL 1 час
    await redis_client.setex(
        f"{redis_key}:ids",
        60 * 60,
        json.dumps(ids),
    )
    # Сбрасываем позицию
    await redis_client.setex(f"{redis_key}:pos", 60 * 60, "0")

    return ids


async def _get_next_genre_id(redis_key: str, db: AsyncSession) -> Optional[int]:
    """
    Возвращает ID следующей карточки из ленты и инкрементирует позицию.
    Если лента закончилась — формирует новую.
    """
    pos_str = await redis_client.get(f"{redis_key}:pos")
    pos = int(pos_str) if pos_str else 0

    ids = await _get_or_create_feed(redis_key, db)
    if not ids:
        return None

    if pos >= len(ids):
        # Лента закончилась — формируем новую
        pos = 0
        # Удаляем старый список, чтобы _get_or_create_feed сгенерировал новый
        await redis_client.delete(f"{redis_key}:ids")
        ids = await _get_or_create_feed(redis_key, db)

    genre_id = ids[pos]

    # Инкрементируем позицию
    await redis_client.setex(f"{redis_key}:pos", 60 * 60, str(pos + 1))

    return genre_id


@router.get(
    "",
    response_model=GenreOut,
    summary="Лента",
    description=(
        "Возвращает одну опубликованную услугу из ленты. "
        "Лента формируется в Redis: 100 случайных неповторяющихся ID на сессию. "
        "После просмотра 100 карточек формируется новая лента. "
        "Параметр id — открыть конкретный жанр (опционально). "
        "Без id — следующая карточка из ленты. "
        "Доступно без авторизации."
    ),
)
async def get_feed(
    id: Optional[int] = Query(None, description="ID конкретного жанра (опционально)"),
    session_id: Optional[str] = Cookie(None, alias="session_id"),
    db: AsyncSession = Depends(get_db),
    current_user_id: Optional[int] = Depends(get_current_user_optional),
    response: Response = Response(),
):
    # Определяем ключ Redis: для авторизованного — по user_id, для гостя — по session_id
    if current_user_id is not None:
        redis_key = f"feed:user:{current_user_id}"
    else:
        # Если session_id нет в cookie — генерируем новый
        if not session_id:
            session_id = uuid.uuid4().hex
            # Устанавливаем cookie на 7 дней
            response.set_cookie(
                key="session_id",
                value=session_id,
                max_age=60 * 60 * 24 * 7,
                httponly=True,
                samesite="lax",
            )
        redis_key = f"feed:guest:{session_id}"

    # Если передан конкретный id — возвращаем его (обратная совместимость)
    if id is not None:
        stmt = select(Genre).where(Genre.id == id, Genre.status == "published").limit(1)
        result = await db.execute(stmt)
        genre = result.scalar_one_or_none()
        if not genre:
            raise HTTPException(status_code=404, detail="Genre not found")
        return await _to_genre_out(db, genre, current_user_id)

    # Иначе — берём следующую карточку из Redis-ленты
    # Защита от бесконечного цикла: максимум FEED_SIZE попыток
    for _ in range(FEED_SIZE):
        genre_id = await _get_next_genre_id(redis_key, db)
        if genre_id is None:
            raise HTTPException(status_code=404, detail="No published genres")

        stmt = select(Genre).where(Genre.id == genre_id, Genre.status == "published").limit(1)
        result = await db.execute(stmt)
        genre = result.scalar_one_or_none()

        if genre:
            return await _to_genre_out(db, genre, current_user_id)
        # Карточка могла быть удалена — пробуем следующую

    raise HTTPException(status_code=404, detail="No valid genres in feed")