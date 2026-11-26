# GenreSense API

REST API для сервиса **«Определение жанра текста по лексическим маркерам»**.

Приложение позволяет:
- публиковать жанры текста с краткой информацией и медиа;
- фильтровать жанры по частоте лексических маркеров;
- ставить и снимать лайки;
- регистрировать пользователей и входить в систему.

Аутентификация — через **сессии в Redis** и **HTTP-only cookie**. Разграничение прав: гость, пользователь, модератор.

---

## Стек технологий

- **FastAPI** — веб-фреймворк
- **SQLAlchemy** (async) — ORM
- **PostgreSQL** — база данных
- **Alembic** — миграции
- **MinIO** — S3-совместимое хранилище файлов
- **Redis** — хранилище сессий
- **Passlib + bcrypt** — хеширование паролей
- **Pydantic** — схемы и валидация

---

## HTTP-методы

### Домен «Пользователи» (`/api/users`)

| Метод | URL | Описание | Тело запроса | Ответ |
|-------|-----|----------|--------------|-------|
| POST | `/api/users/register` | Регистрация нового пользователя | `{ "username": "string", "password": "string" }` | `UserOut` (201) |
| POST | `/api/users/login` | Вход. Создаёт сессию в Redis и ставит cookie | `{ "username": "string", "password": "string" }` | `UserOut` (200) + Set-Cookie |
| POST | `/api/users/logout` | Выход. Удаляет сессию из Redis и очищает cookie | — | `{ "message": "logout ok" }` (200) |

### Домен «Услуги» (`/api`)

| Метод | URL | Описание | Параметры | Ответ |
|-------|-----|----------|-----------|-------|
| GET | `/api/genres` | Список опубликованных жанров с фильтром по частоте | `?min_freq=0.5&max_freq=0.9` | `GenreListOut` (200) |
| GET | `/api/feed` | Лента: первая опубликованная / по id / следующая | `?id=5&next=true` | `GenreOut` (200 / 404) |
| GET | `/api/draft` | Черновик текущего пользователя | — | `GenreOut` (200 / 404) |
| POST | `/api/genres` | Создать жанр + загрузить файлы | `multipart/form-data`: `title`, `image`, `video` | `GenreOut` (201) |
| PUT | `/api/genres/{id}/publish` | Опубликовать жанр (draft → published) | `multipart/form-data`: `description`, `frequency`, `avg_length` | `GenreOut` (200) |
| DELETE | `/api/genres/{id}` | Логическое удаление (soft delete) | — | 204 No Content |
| POST | `/api/genres/{id}/like` | Поставить/снять лайк | `{ "value": 1 }` или `{ "value": 0 }` | `LikeResponse` (200) |

**Итого: 10 методов** (3 GET, 5 POST, 1 PUT, 1 DELETE).

> **Примечание:** «Лента» — один логический метод домена «Услуги», реализованный через один эндпоинт `GET /api/feed` с обязательным параметром `id` и опциональным `next`.

---

## Аутентификация и авторизация

Авторизация реализована через **сессии в Redis** и **HTTP-only cookie**.

### Как работает вход

1. Клиент отправляет `POST /api/users/login` с `username` и `password`.
2. Сервер проверяет пароль через bcrypt.
3. При успехе создаётся уникальный `session_id` (uuid4) и сохраняется в Redis:
   - Ключ: `session:{session_id}`
   - Значение: `{"user_id": ..., "role": ..., "username": ...}`
   - TTL: 7 дней
4. Cookie `session_id` устанавливается в ответе с флагами `httponly=True` и `samesite=lax`.

### Как работает выход

1. Клиент отправляет `POST /api/users/logout`.
2. Сервер читает `session_id` из cookie.
3. Удаляет ключ `session:{session_id}` из Redis.
4. Очищает cookie у клиента.

### Как проверяется авторизация

В файле `api/deps.py` три зависимости:
- `get_current_user` — требует авторизации (иначе 401). Возвращает `user_id`.
- `get_current_user_optional` — работает и для гостя (возвращает `None`).
- `get_current_role` — возвращает роль текущего пользователя или `None`.

---

## Роли и права доступа

| Метод | Гость | User | Moderator |
|-------|-------|------|-----------|
| `GET /api/genres` | ✅ | ✅ | ✅ |
| `GET /api/feed` | ✅ | ✅ | ✅ |
| `POST /api/users/register` | ✅ | ✅ | ✅ |
| `POST /api/users/login` | ✅ | ✅ | ✅ |
| `GET /api/draft` | ❌ 401 | ✅ | ✅ |
| `POST /api/genres` | ❌ 401 | ✅ | ✅ |
| `PUT /publish` | ❌ 401 | ✅ (только своё) | ✅ (только своё) |
| `DELETE /api/genres/{id}` | ❌ 401 | ✅ **только своё** | ✅ **любое** |
| `POST /like` | ❌ 401 | ✅ | ✅ |
| `POST /api/users/logout` | ❌ 401 | ✅ | ✅ |

**Разграничение прав модератора:** обычный пользователь может удалить только свою услугу. Модератор (роль `moderator`) — любую.

---

## Хранение в Redis

Ключи сессий имеют вид `session:{uuid}`. Значение — JSON:

```json
{
  "user_id": 4,
  "role": "user",
  "username": "test2"
}
```

Просмотр активных сессий:

```bash
docker exec -it redis redis-cli keys "*"
docker exec -it redis redis-cli get session:<session_id>
```

Lua-скрипт для получения списка логинов всех активных пользователей:

```bash
docker exec -it redis redis-cli EVAL "local keys = redis.call('keys', 'session:*'); local logins = {}; for i, key in ipairs(keys) do local data = redis.call('get', key); if data then local decoded = cjson.decode(data); logins[#logins + 1] = decoded['username']; end; end; return logins" 0
```

---

## Правила бизнес-логики

- **Статусы:** `draft` → `published` → `deleted`. Переход только в одну сторону, откатить нельзя.
- **Системные поля** (`id`, `status`, `creator_id`, `created_at`, `formed_at`) вычисляются на бэкенде. Клиент их не передаёт.
- **У одного пользователя** может быть **не более одного черновика**.
- **Записи в статусе `deleted`** не передаются клиенту (404).
- **Статус** клиенту не передаётся — это внутреннее поле БД.
- **Логическое удаление** реализовано через SQL `UPDATE` (без ORM) — как требует задание.
- **Лайки:** `value=1` — поставить, `value=0` — снять. Повторный лайк не дублируется (уникальное ограничение `uq_likes_user_genre`).
- **Пароли** хранятся в виде bcrypt-хеша. Никогда не передаются клиенту.

---

## Таблицы БД

### Таблица `users`

| Поле | Тип | Ограничения | Описание |
|------|-----|-------------|----------|
| `id` | integer | PK, index | Уникальный идентификатор |
| `username` | varchar(50) | NOT NULL, UNIQUE | Имя пользователя |
| `password` | varchar(255) | NOT NULL | Хеш пароля (bcrypt) |
| `role` | varchar(20) | NOT NULL | Роль: `user`, `moderator` |

### Таблица `genres`

| Поле | Тип | Ограничения | Описание |
|------|-----|-------------|----------|
| `id` | integer | PK, index | Уникальный идентификатор |
| `title` | varchar(100) | NOT NULL | Название жанра |
| `description` | varchar(500) | NULL | Краткое описание |
| `status` | varchar(20) | NOT NULL | Статус: `draft`, `published`, `deleted` |
| `image_url` | varchar(255) | NULL | Ссылка на изображение (MinIO) |
| `video_url` | varchar(255) | NULL | Ссылка на видео (MinIO) |
| `frequency` | float | NULL | Частота лексических маркеров (0…1) |
| `avg_length` | integer | NULL | Средняя длина текста (символы) |
| `created_at` | datetime | NOT NULL | Дата создания |
| `formed_at` | datetime | NULL | Дата публикации |
| `creator_id` | integer | FK → users.id, NOT NULL | Автор услуги |

### Таблица `likes`

| Поле | Тип | Ограничения | Описание |
|------|-----|-------------|----------|
| `id` | integer | PK, index | Уникальный идентификатор |
| `user_id` | integer | FK → users.id, NOT NULL | Пользователь, поставивший лайк |
| `genre_id` | integer | FK → genres.id, NOT NULL | Жанр, которому поставлен лайк |
| `(user_id, genre_id)` | — | UNIQUE (`uq_likes_user_genre`) | Один пользователь — один лайк на жанр |

**Каскадное удаление запрещено** — все внешние ключи без `ON DELETE CASCADE`.

---

## Схемы ответов

### `GenreOut`

```json
{
  "id": 1,
  "title": "Хроника",
  "description": "Документальное повествование...",
  "image_url": "http://localhost:9000/genre-assets/img_abc.jpg",
  "video_url": "http://localhost:9000/genre-assets/vid_def.mp4",
  "frequency": 0.72,
  "avg_length": 1500,
  "created_at": "2025-10-01T12:00:00",
  "formed_at": "2025-10-01T12:30:00",
  "creator_id": 1,
  "likes_count": 3,
  "is_liked": true,
  "is_mine": true
}
```

### `GenreListOut`

```json
{
  "items": [],
  "total": 0
}
```

### `LikeResponse`

```json
{
  "genre_id": 1,
  "likes_count": 4,
  "is_liked": true
}
```

### `UserOut`

```json
{
  "id": 1,
  "username": "test_user",
  "role": "user"
}
```

---

## Запуск проекта

1. Запустить PostgreSQL (Postgres.app → Start).
2. Запустить MinIO:
   ```
   docker start minio_storage
   ```
3. Запустить Redis:
   ```
   docker start redis
   ```
4. Активировать виртуальное окружение:
   ```
   source genre_classifier_env/bin/activate
   ```
5. Применить миграции:
   ```
   alembic upgrade head
   ```
6. Запустить сервер:
   ```
   python main.py
   ```
7. Открыть Swagger UI:
   ```
   http://127.0.0.1:8000/docs
   ```