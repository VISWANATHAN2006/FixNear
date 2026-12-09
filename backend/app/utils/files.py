import uuid
from pathlib import Path
from typing import Set
from fastapi import HTTPException, UploadFile, status

from app.core.config import get_settings

IMAGE_EXTENSIONS: Set[str] = {".jpg", ".jpeg", ".png", ".webp"}
DOCUMENT_EXTENSIONS: Set[str] = {".jpg", ".jpeg", ".png", ".webp", ".pdf"}

IMAGE_MIME_TYPES: Set[str] = {"image/jpeg", "image/png", "image/webp"}
DOCUMENT_MIME_TYPES: Set[str] = {"image/jpeg", "image/png", "image/webp", "application/pdf"}


async def save_upload_file(
    upload: UploadFile,
    subfolder: str,
    allow_pdf: bool = False,
) -> str:
    """Validate and store an uploaded image or verification document locally."""
    settings = get_settings()
    if not upload.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file must have a valid filename.",
        )

    ext = Path(upload.filename).suffix.lower()
    allowed_exts = DOCUMENT_EXTENSIONS if allow_pdf else IMAGE_EXTENSIONS
    allowed_mimes = DOCUMENT_MIME_TYPES if allow_pdf else IMAGE_MIME_TYPES

    if ext not in allowed_exts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file extension '{ext}'. Allowed: {', '.join(sorted(allowed_exts))}",
        )

    if upload.content_type and upload.content_type.lower() not in allowed_mimes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file content type '{upload.content_type}'.",
        )

    content = await upload.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
        )

    target_dir = settings.upload_path / subfolder
    target_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    file_path = target_dir / filename
    file_path.write_bytes(content)

    return f"/uploads/{subfolder}/{filename}"
