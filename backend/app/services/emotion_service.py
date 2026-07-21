"""Emotion detection service — persists logs to PostgreSQL."""

import uuid
from typing import Optional

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.cv.emotion import analyze_emotion
from app.cv.utils import save_user_image
from app.models.emotion_log import EmotionLog, EmotionSource
from app.models.user import User
from app.schemas.emotion import EmotionResponse

settings = get_settings()
MAX_BYTES = settings.max_upload_size_mb * 1024 * 1024


class EmotionService:
    @staticmethod
    async def detect_from_upload(
        db: Session,
        user: User,
        file: UploadFile,
        session_id: Optional[uuid.UUID] = None,
        source: str = "webcam",
        include_preview: bool = False,
    ) -> EmotionResponse:
        image_bytes = await EmotionService._read_image(file)
        analysis = analyze_emotion(image_bytes, include_preview=include_preview)

        image_path = None
        if analysis["face_detected"]:
            image_path = save_user_image(user.id, image_bytes, prefix="emotion")

        try:
            source_enum = EmotionSource(source)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Invalid emotion source",
            ) from exc

        log = EmotionLog(
            user_id=user.id,
            session_id=session_id,
            emotion=analysis["emotion"],
            confidence=analysis["confidence"],
            source=source_enum,
            image_path=image_path,
            raw_scores=analysis.get("raw_scores") or {},
        )
        db.add(log)
        db.commit()
        db.refresh(log)

        return EmotionResponse(
            id=log.id,
            emotion=log.emotion.value,
            confidence=log.confidence,
            source=log.source.value,
            session_id=log.session_id,
            raw_scores=log.raw_scores,
            face_detected=analysis["face_detected"],
            detected_at=log.detected_at,
            bbox=analysis.get("bbox"),
            method=analysis.get("method"),
            annotated_image_base64=analysis.get("annotated_image_base64"),
        )

    @staticmethod
    async def _read_image(file: UploadFile) -> bytes:
        if not file.content_type or not file.content_type.startswith("image/"):
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail="File must be an image (image/jpeg, image/png, etc.)",
            )

        data = await file.read()
        if len(data) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Empty image upload",
            )
        if len(data) > MAX_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"Image exceeds {settings.max_upload_size_mb} MB limit",
            )
        return data
