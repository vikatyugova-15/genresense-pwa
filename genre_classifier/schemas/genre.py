from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class GenreOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    image_url: Optional[str] = None
    video_url: Optional[str] = None
    frequency: float
    avg_length: int
    created_at: Optional[datetime] = None
    formed_at: Optional[datetime] = None
    creator_id: int
    likes_count: int = 0
    is_liked: bool = False
    is_mine: bool = False


class GenreListOut(BaseModel):
    items: list[GenreOut]
    total: int


class GenreCreate(BaseModel):
    title: str
    description: str = ""
    frequency: float = 0.0
    avg_length: int = 0