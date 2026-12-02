from datetime import datetime
from typing import Optional

from fastapi import (
    APIRouter, Depends, HTTPException, status,
    Query, Form, File, UploadFile,
)
from sqlalchemy import select, text, func
from sqlalchemy.ext.asyncio import AsyncSession

from api.deps import get_current_user, get_current_user_optional, get_current_role
from db.session import get_db
from models import Genre, Like
from schemas import GenreOut, GenreListOut, LikeRequest, LikeResponse
from media.genre_media import upload_genre_media


router = APIRouter(prefix="/api", tags=["genres"])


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
    "/genres",
    response_model=GenreListOut,
    summary="Список жанров",
    description=(
        "Возвращает опубликованные жанры с фильтром по частоте лексических маркеров. "
        "Доступно без авторизации. Для гостя поля is_liked и is_mine — false. "
        "Поддерживает пагинацию через параметры page и limit."
    ),
)
async def list_genres(
    min_freq: Optional[float] = Query(None),
    max_freq: Optional[float] = Query(None),
    page: int = Query(1, ge=1, description="Номер страницы (начиная с 1)"),
    limit: Optional[int] = Query(None, ge=1, le=100, description="Количество записей на странице"),
    db: AsyncSession = Depends(get_db),
    current_user_id: Optional[int] = Depends(get_current_user_optional),
):
    # Базовый фильтр — только опубликованные
    base_where = [Genre.status == "published"]
    if min_freq is not None:
        base_where.append(Genre.frequency >= min_freq)
    if max_freq is not None:
        base_where.append(Genre.frequency <= max_freq)

    # Считаем общее количество записей, подходящих под фильтр
    count_stmt = select(func.count(Genre.id)).where(*base_where)
    count_result = await db.execute(count_stmt)
    total = count_result.scalar() or 0

    # Основной запрос с фильтрами и сортировкой
    stmt = select(Genre).where(*base_where).order_by(Genre.id)

    # Применяем пагинацию только если limit задан
    if limit is not None:
        offset = (page - 1) * limit
        stmt = stmt.offset(offset).limit(limit)

    result = await db.execute(stmt)
    genres = result.scalars().all()

    items = [await _to_genre_out(db, g, current_user_id) for g in genres]

    return GenreListOut(
        items=items,
        total=total,
        page=page if limit is not None else None,
        limit=limit,
    )


@router.get(
    "/draft",
    response_model=GenreOut,
    summary="Черновик пользователя",
    description=(
        "Возвращает черновик текущего пользователя. "
        "У одного пользователя не может быть больше одного черновика. "
        "Требует авторизации."
    ),
)
async def get_draft(
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
):
    stmt = select(Genre).where(
        Genre.creator_id == current_user_id,
        Genre.status == "draft",
    )
    result = await db.execute(stmt)
    draft = result.scalar_one_or_none()

    if not draft:
        raise HTTPException(status_code=404, detail="Draft not found")

    return await _to_genre_out(db, draft, current_user_id)


@router.post(
    "/genres",
    response_model=GenreOut,
    status_code=status.HTTP_201_CREATED,
    summary="Создать черновик",
    description=(
        "Создаёт черновик с названием и медиафайлами (изображение и видео). "
        "Файлы загружаются в MinIO, URL сохраняются в БД. "
        "Если у пользователя уже есть черновик — 400. Требует авторизации."
    ),
)
async def create_genre(
    title: str = Form(...),
    image: UploadFile = File(None),
    video: UploadFile = File(None),
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
):
    stmt = select(Genre).where(
        Genre.creator_id == current_user_id,
        Genre.status == "draft",
    )
    result = await db.execute(stmt)
    existing = result.scalar_one_or_none()

    if existing:
        raise HTTPException(status_code=400, detail="Draft already exists")

    image_url = ""
    video_url = ""

    if image and image.filename:
        image_url = await upload_genre_media(image, media_prefix="img_")

    if video and video.filename:
        video_url = await upload_genre_media(video, media_prefix="vid_")

    new_genre = Genre(
        title=title,
        description="",
        status="draft",
        image_url=image_url,
        video_url=video_url,
        frequency=0.0,
        avg_length=0,
        creator_id=current_user_id,
    )
    db.add(new_genre)
    await db.commit()
    await db.refresh(new_genre)

    return await _to_genre_out(db, new_genre, current_user_id)


@router.put(
    "/genres/{genre_id}/publish",
    response_model=GenreOut,
    summary="Опубликовать жанр",
    description=(
        "Меняет статус draft → published и заполняет description, frequency, avg_length. "
        "Только создатель услуги может её опубликовать. Требует авторизации."
    ),
)
async def publish_genre(
    genre_id: int,
    description: str = Form(...),
    frequency: float = Form(...),
    avg_length: int = Form(...),
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
):
    stmt = select(Genre).where(Genre.id == genre_id)
    result = await db.execute(stmt)
    genre = result.scalar_one_or_none()

    if not genre:
        raise HTTPException(status_code=404, detail="Genre not found")

    if genre.creator_id != current_user_id:
        raise HTTPException(status_code=403, detail="Forbidden")

    if genre.status != "draft":
        raise HTTPException(status_code=400, detail="Only draft can be published")

    genre.description = description
    genre.frequency = frequency
    genre.avg_length = avg_length
    genre.status = "published"
    genre.formed_at = datetime.utcnow()

    await db.commit()
    await db.refresh(genre)

    return await _to_genre_out(db, genre, current_user_id)


@router.delete(
    "/genres/{genre_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удалить жанр",
    description=(
        "Логическое удаление — статус меняется на deleted через SQL UPDATE. "
        "Создатель удаляет только свою услугу, модератор — любую. "
        "Требует авторизации."
    ),
)
async def delete_genre(
    genre_id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
    current_role: Optional[str] = Depends(get_current_role),
):
    stmt = select(Genre).where(Genre.id == genre_id)
    result = await db.execute(stmt)
    genre = result.scalar_one_or_none()

    if not genre:
        raise HTTPException(status_code=404, detail="Genre not found")

    if genre.creator_id != current_user_id and current_role != "moderator":
        raise HTTPException(status_code=403, detail="Forbidden")

    if genre.status == "deleted":
        raise HTTPException(status_code=404, detail="Genre not found")

    update_query = text("""
        UPDATE genres
        SET status = 'deleted'
        WHERE id = :id
    """)
    await db.execute(update_query, {"id": genre_id})
    await db.commit()

    return None


@router.post(
    "/genres/{genre_id}/like",
    response_model=LikeResponse,
    summary="Лайк / снять лайк",
    description=(
        "value=1 — поставить лайк, value=0 — снять. "
        "Повторный лайк не дублируется — на паре (user_id, genre_id) стоит UNIQUE. "
        "Требует авторизации."
    ),
)
async def like_genre(
    genre_id: int,
    data: LikeRequest,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user),
):
    stmt = select(Genre).where(Genre.id == genre_id)
    result = await db.execute(stmt)
    genre = result.scalar_one_or_none()

    if not genre:
        raise HTTPException(status_code=404, detail="Genre not found")

    stmt = select(Like).where(
        Like.genre_id == genre_id,
        Like.user_id == current_user_id,
    )
    result = await db.execute(stmt)
    existing_like = result.scalar_one_or_none()

    if data.value == 1:
        if not existing_like:
            db.add(Like(user_id=current_user_id, genre_id=genre_id))
            await db.commit()
    elif data.value == 0:
        if existing_like:
            await db.delete(existing_like)
            await db.commit()

    likes_count = await _likes_count(db, genre_id)
    is_liked = await _is_liked(db, genre_id, current_user_id)

    return LikeResponse(
        genre_id=genre_id,
        likes_count=likes_count,
        is_liked=is_liked,
    )