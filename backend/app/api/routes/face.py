"""Face recognition and enrollment route."""

from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.schemas.face import FaceRecognitionResponse
from app.services.face_service import FaceService

router = APIRouter(tags=["Computer Vision"])


@router.post(
    "/face-recognition",
    response_model=FaceRecognitionResponse,
    summary="Recognize or enroll a face for the authenticated user",
)
async def face_recognition(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_active_user)],
    file: Annotated[UploadFile, File(description="JPEG/PNG face image")],
    enroll: Annotated[bool, Form()] = False,
    replace_existing: Annotated[bool, Form()] = True,
    mark_attendance: Annotated[bool, Form()] = False,
) -> FaceRecognitionResponse:
    """
    - **enroll=false** (default): match uploaded face against enrolled reference.
    - **enroll=true**: save uploaded face as the user's reference image.
    - **mark_attendance=true**: on successful match, check in attendance for today.
    """
    return await FaceService.recognize(
        db,
        current_user,
        file,
        enroll=enroll,
        replace_existing=replace_existing,
        mark_attendance=mark_attendance,
    )
