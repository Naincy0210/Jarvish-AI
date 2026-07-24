"""Emotion detection API schemas."""

import uuid
from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, Field


class EmotionResponse(BaseModel):
    id: uuid.UUID
    emotion: str
    confidence: float
    source: str
    session_id: Optional[uuid.UUID] = None
    raw_scores: Optional[dict[str, Any]] = None
    face_detected: bool
    detected_at: datetime


class EmotionRequest(BaseModel):
    """Optional JSON body fields when not using multipart upload."""

    session_id: Optional[uuid.UUID] = None
    source: str = Field(default="webcam", pattern="^(webcam|upload|face_recognition)$")
