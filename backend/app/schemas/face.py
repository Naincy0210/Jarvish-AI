"""Face recognition API schemas."""

import uuid
from typing import Optional

from pydantic import BaseModel, Field


class FaceRecognitionResponse(BaseModel):
    recognized: bool
    user_id: Optional[uuid.UUID] = None
    matched_user_email: Optional[str] = None
    confidence: float
    face_detected: bool
    enrolled: bool = False
    image_path: Optional[str] = None
    message: str


class FaceEnrollRequest(BaseModel):
    """Optional metadata for face enrollment."""

    replace_existing: bool = Field(default=True)
