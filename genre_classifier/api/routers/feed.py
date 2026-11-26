from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func, case
from sqlalchemy.ext.asyncio import AsyncSession

from api.deps import get_current_user_optional
from db.session import get_db
from models import Genre, Like
from schemas import GenreOut


router = APIRouter(prefix="/api/feed", tags=["feed"])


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


@router.get(
    "",
    response_model=GenreOut,
    summary="Лента",
    description=(
        "Возвращает одну опубликованную услугу. "
        "Параметр id обязателен — открывает конкретный жанр. "
        "При next=true возвращает следующую после указанной с зацикливанием. "
        "Доступно без авторизации."
    ),
)
async def get_feed(
    id: int = Query(..., description="ID жанра"),
    next: bool = Query(False, description="Вернуть следующую после указанной"),
    db: AsyncSession = Depends(get_db),
    current_user_id: Optional[int] = Depends(get_current_user_optional),
):
    if next:
        stmt = (
            select(Genre)
            .where(Genre.status == "published")
            .order_by(
                case((Genre.id > id, 0), else_=1),
                Genre.id,
            )
            .limit(1)
        )
    else:
        stmt = (
            select(Genre)
            .where(Genre.id == id, Genre.status == "published")
            .limit(1)
        )

    result = await db.execute(stmt)
    genre = result.scalar_one_or_none()

    if not genre:
        raise HTTPException(status_code=404, detail="Genre not found")

    return await _to_genre_out(db, genre, current_user_id)