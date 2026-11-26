from pydantic import BaseModel, ConfigDict


class UserOut(BaseModel):
    """Публичное представление пользователя (без пароля)."""
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    role: str


class UserRegister(BaseModel):
    """Данные для регистрации."""
    username: str
    password: str


class UserLogin(BaseModel):
    """Данные для аутентификации."""
    username: str
    password: str