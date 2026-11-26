from pydantic import BaseModel


class LikeRequest(BaseModel):
    
    value: int


class LikeResponse(BaseModel):
    
    genre_id: int
    likes_count: int
    is_liked: bool