from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from db.base import Base


class Genre(Base):
   
    __tablename__ = "genres"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(100), nullable=False)
    description = Column(String(500), nullable=False, default="")

    status = Column(String(20), nullable=False, default="draft")

    image_url = Column(String(255), nullable=True)
    video_url = Column(String(255), nullable=True)

    frequency = Column(Float, nullable=False, default=0.0)     
    avg_length = Column(Integer, nullable=False, default=0)     

    created_at = Column(DateTime, default=datetime.utcnow)      
    formed_at = Column(DateTime, nullable=True)                 

    creator_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    creator = relationship("User", back_populates="genres")
    likes = relationship("Like", back_populates="genre")