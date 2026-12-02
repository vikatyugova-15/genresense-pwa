from sqlalchemy.ext.asyncio import (
    create_async_engine,
    AsyncSession,
    async_sessionmaker,
)
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from core.config import settings

# ============================================
# Асинхронный движок (для FastAPI)
# ============================================
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=False,
    future=True,
)

async_session_maker = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def get_db():
    """FastAPI-зависимость: выдаёт асинхронную сессию БД."""
    async with async_session_maker() as session:
        yield session


# ============================================
# Синхронный движок (для seed-скриптов)
# ============================================
# Преобразуем async URL в sync: postgresql+asyncpg:// -> postgresql://
SYNC_DATABASE_URL = settings.DATABASE_URL.replace("postgresql+asyncpg", "postgresql")

sync_engine = create_engine(
    SYNC_DATABASE_URL,
    echo=False,
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=sync_engine,
)