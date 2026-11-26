from contextlib import asynccontextmanager

from fastapi import FastAPI
import uvicorn

from api.routers.users import router as users_router
from api.routers.genres import router as genres_router
from api.routers.feed import router as feed_router

from db.redis import redis_client


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        await redis_client.ping()
        print("Redis: connected")
    except Exception as e:
        print(f"Redis: connection error — {e}")
    yield
    await redis_client.aclose()


tags_metadata = [
    {
        "name": "users",
        "description": "Регистрация, вход и выход. Хранение сессий в Redis через cookie.",
    },
    {
        "name": "genres",
        "description": "Управление услугами (жанрами): список, черновик, создание, публикация, удаление, лайки.",
    },
    {
        "name": "feed",
        "description": "Лента опубликованных услуг. Доступна без авторизации.",
    },
]


app = FastAPI(
    title="GenreSense API",
    version="4.0",
    description=(
        "REST API для сервиса «Определение жанра текста по лексическим маркерам». "
        "Аутентификация через сессии в Redis и cookie. "
        "Разграничение прав: гость, пользователь, модератор."
    ),
    openapi_tags=tags_metadata,
    lifespan=lifespan,
)

app.include_router(users_router)
app.include_router(genres_router)
app.include_router(feed_router)


if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)