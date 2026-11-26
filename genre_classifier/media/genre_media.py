import io
import uuid
from pathlib import Path

from minio import Minio
from minio.error import S3Error
from fastapi import UploadFile, HTTPException

from core.config import settings



_media_client = Minio(
    settings.MINIO_ENDPOINT,
    access_key=settings.MINIO_ACCESS_KEY,
    secret_key=settings.MINIO_SECRET_KEY,
    secure=False,
)


def _generate_media_name(original: str, media_prefix: str = "") -> str:
    ext = Path(original).suffix.lower() or ""
    return f"{media_prefix}{uuid.uuid4().hex}{ext}"


async def upload_genre_media(file: UploadFile, media_prefix: str = "") -> str:
    
    if not file or not file.filename:
        return ""

    filename = _generate_media_name(file.filename, media_prefix)

    try:
        content = await file.read()
        size = len(content)

        _media_client.put_object(
            bucket_name=settings.MINIO_BUCKET,
            object_name=filename,
            data=io.BytesIO(content),
            length=size,
            content_type=file.content_type or "application/octet-stream",
        )

        return f"{settings.MINIO_PUBLIC_URL}/{filename}"

    except S3Error as e:
        raise HTTPException(status_code=500, detail=f"MinIO error: {e}")