from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from core.config import settings

# Преобразуем async URL в sync (postgresql+asyncpg -> postgresql)
SYNC_DATABASE_URL = settings.DATABASE_URL.replace("postgresql+asyncpg", "postgresql")

engine = create_engine(SYNC_DATABASE_URL, echo=False)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)