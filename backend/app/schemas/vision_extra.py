"""Face / emotion enrichment schemas for Module 5."""

from typing import Any, Optional

from pydantic import BaseModel, Field


class FaceBox(BaseModel):
    x: int
    y: int
    w: int
    h: int


class FaceDetectResponse(BaseModel):
    face_count: int
    faces: list[FaceBox]
    annotated_image_base64: Optional[str] = None


class EmotionLabelItem(BaseModel):
    id: str
    label: str
    color: str


class AttendanceCheckInResponse(BaseModel):
    id: str
    attendance_date: str
    status: str
    source: str
    check_in_time: str
    created: bool
    message: str


class AttendanceListResponse(BaseModel):
    total: int
    items: list[dict[str, Any]] = Field(default_factory=list)
