"""
Генератор тестовых данных для ЛР по индексам.
Запуск (из папки genre_classifier, в активированном venv):
    python -m scripts.seed_genres
"""
import random
from datetime import datetime, timedelta

from faker import Faker
from sqlalchemy import select

from db.sync_session import SessionLocal
from models.genre import Genre
from models.user import User

fake = Faker('ru_RU')

NUM_ENTRIES = 100_000
BATCH_SIZE = 5_000
GENRE_TYPES = ["Хроника", "Житие", "Договор", "Поэма"]


def get_or_create_users(db):
    """Создаёт 3 тестовых пользователя, если их нет."""
    users = db.execute(select(User).limit(10)).scalars().all()
    if users:
        return [u.id for u in users]

    users = []
    for i in range(1, 4):
        u = User(username=f"seed_user_{i}", password="hashed_password", role="user")
        db.add(u)
    db.commit()
    return [u.id for u in db.execute(select(User).limit(10)).scalars().all()]


def main():
    db = SessionLocal()
    try:
        user_ids = get_or_create_users(db)
        print(f"Создатели: {user_ids}")

        existing = db.query(Genre).count()
        print(f"Записей в БД до генерации: {existing}")

        base_time = datetime.now() - timedelta(days=365)

        for start in range(0, NUM_ENTRIES, BATCH_SIZE):
            rows = []
            for i in range(start, min(start + BATCH_SIZE, NUM_ENTRIES)):
                genre_type = GENRE_TYPES[i % len(GENRE_TYPES)]
                rows.append({
                    "title": f"{genre_type} №{i}",
                    "description": fake.text(max_nb_chars=200),
                    "status": "published",
                    "frequency": round(random.uniform(0.0, 1.0), 4),
                    "avg_length": random.randint(200, 5000),
                    "creator_id": random.choice(user_ids),
                    "created_at": base_time + timedelta(seconds=i),
                })
            db.bulk_insert_mappings(Genre, rows)
            db.commit()
            print(f"Вставлено: {min(start + BATCH_SIZE, NUM_ENTRIES)} / {NUM_ENTRIES}")

        print(f"Готово. Всего в БД: {db.query(Genre).count()}")
    finally:
        db.close()


if __name__ == "__main__":
    main()