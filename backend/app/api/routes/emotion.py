"""Emotion detection route."""

import uuid
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.schemas.emotion import EmotionResponse
from app.services.emotion_service import EmotionService

router = APIRouter(tags=["Computer Vision"])


@router.post(
    "/emotion",
    response_model=EmotionResponse,
    summary="Detect emotion from a webcam or uploaded image",
)
async def detect_emotion(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_active_user)],
    file: Annotated[UploadFile, File(description="JPEG/PNG image frame")],
    session_id: Annotated[Optional[uuid.UUID], Form()] = None,
    source: Annotated[str, Form()] = "webcam",
    include_preview: Annotated[bool, Form()] = False,
) -> EmotionResponse:
    return await EmotionService.detect_from_upload(
        db,
        current_user,
        file,
        session_id=session_id,
        source=source,
        include_preview=include_preview,
    )
