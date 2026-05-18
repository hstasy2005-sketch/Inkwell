import io
import uuid
from datetime import datetime, timezone
from pathlib import Path

import aiofiles
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from PIL import Image

from app.config import settings
from app.deps import get_current_user
from app.models import User

router = APIRouter(prefix="/uploads", tags=["uploads"])

ALLOWED_MIME = {"image/jpeg", "image/png", "image/webp", "image/gif"}
MIME_TO_EXT = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
}


@router.post("/image")
async def upload_image(
    file: UploadFile = File(...),
    _current: User = Depends(get_current_user),
):
    if file.content_type not in ALLOWED_MIME:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Недопустимый тип файла")
    data = await file.read()
    if len(data) > settings.MAX_UPLOAD_SIZE:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "Файл слишком большой")
    try:
        with Image.open(io.BytesIO(data)) as img:
            img.verify()
    except Exception as exc:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Файл не является изображением") from exc

    now = datetime.now(timezone.utc)
    ext = MIME_TO_EXT[file.content_type]
    sub = Path(settings.UPLOAD_DIR) / f"{now.year:04d}" / f"{now.month:02d}"
    sub.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4()}.{ext}"
    dest = sub / filename
    async with aiofiles.open(dest, "wb") as f:
        await f.write(data)
    rel = dest.relative_to(Path(settings.UPLOAD_DIR)).as_posix()
    return {"url": f"/uploads/{rel}"}
