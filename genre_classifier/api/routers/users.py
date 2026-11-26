from fastapi import APIRouter, Depends, HTTPException, Response, Cookie, status
from passlib.context import CryptContext
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional

from db.session import get_db
from db.sessions import create_session, delete_session
from models import User
from schemas import UserOut, UserRegister, UserLogin


router = APIRouter(prefix="/api/users", tags=["users"])


_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

SESSION_COOKIE_NAME = "session_id"


def _hash_password(password: str) -> str:
    return _pwd_context.hash(password)


def _verify_password(plain: str, hashed: str) -> bool:
    return _pwd_context.verify(plain, hashed)


@router.post(
    "/register",
    response_model=UserOut,
    status_code=status.HTTP_201_CREATED,
    summary="Регистрация пользователя",
    description=(
        "Создаёт нового пользователя с ролью user. "
        "Пароль хешируется через bcrypt — в БД хранится только хеш. "
        "Доступно без авторизации."
    ),
)
async def register_user(
    data: UserRegister,
    db: AsyncSession = Depends(get_db),
):
    stmt = select(User).where(User.username == data.username)
    result = await db.execute(stmt)
    existing = result.scalar_one_or_none()

    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")

    new_user = User(
        username=data.username,
        password=_hash_password(data.password),
        role="user",
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)

    return new_user


@router.post(
    "/login",
    response_model=UserOut,
    status_code=status.HTTP_200_OK,
    summary="Вход в систему",
    description=(
        "Проверяет логин и пароль. При успехе создаёт сессию в Redis "
        "и устанавливает HTTP-only cookie session_id на 7 дней. "
        "Доступно без авторизации."
    ),
)
async def login_user(
    data: UserLogin,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    stmt = select(User).where(User.username == data.username)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user or not _verify_password(data.password, user.password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    # Создаём сессию в Redis с user_id, role и username
    session_id = await create_session(
        user_id=user.id,
        role=user.role,
        username=user.username,
    )

    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=session_id,
        httponly=True,
        max_age=60 * 60 * 24 * 7,  # 7 дней
        samesite="lax",
    )

    return user


@router.post(
    "/logout",
    status_code=status.HTTP_200_OK,
    summary="Выход из системы",
    description=(
        "Удаляет сессию из Redis по cookie session_id и очищает саму cookie. "
        "Требует авторизации."
    ),
)
async def logout_user(
    response: Response,
    session_id: Optional[str] = Cookie(None),
):
    if session_id:
        await delete_session(session_id)

    response.delete_cookie(SESSION_COOKIE_NAME)

    return {"message": "logout ok"}