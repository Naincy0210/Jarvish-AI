"""Computer vision routes — detect faces, emotions, attendance."""

from typing import Annotated

from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.cv.emotion import emotion_labels
from app.models.user import User
from app.schemas.vision_extra import (
    AttendanceCheckInResponse,
    AttendanceListResponse,
    EmotionLabelItem,
    FaceDetectResponse,
)
from app.services.attendance_service import AttendanceService
from app.services.face_service import FaceService

# Keep original paths (/emotion, /face-recognition) on existing routers.
# This router adds Module 5 enhancements.
router = APIRouter(tags=["Computer Vision"])


@router.post(
    "/face-detect",
    response_model=FaceDetectResponse,
    summary="Detect faces with OpenCV and return bounding boxes",
)
async def face_detect(
    current_user: Annotated[User, Depends(get_current_active_user)],
    file: Annotated[UploadFile, File(description="Image frame")],
) -> FaceDetectResponse:
    _ = current_user
    return await FaceService.detect_only(file)


@router.get(
    "/emotions/labels",
    response_model=list[EmotionLabelItem],
    summary="List supported emotion labels for the UI indicator",
)
def get_emotion_labels(
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> list[EmotionLabelItem]:
    _ = current_user
    return [EmotionLabelItem(**item) for item in emotion_labels()]


@router.get(
    "/attendance",
    response_model=AttendanceListResponse,
    summary="List recent attendance records for the current user",
)
def list_attendance(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_active_user)],
    limit: int = 14,
) -> AttendanceListResponse:
    items = AttendanceService.recent_for_user(db, current_user, limit=min(limit, 60))
    return AttendanceListResponse(total=len(items), items=items)


@router.post(
    "/attendance/check-in",
    response_model=AttendanceCheckInResponse,
    summary="Manual attendance check-in for today",
)
def manual_check_in(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> AttendanceCheckInResponse:
    from app.models.attendance import AttendanceSource

    result = AttendanceService.check_in_today(
        db,
        current_user,
        source=AttendanceSource.MANUAL,
        notes="Manual check-in",
    )
    return AttendanceCheckInResponse(**result)
