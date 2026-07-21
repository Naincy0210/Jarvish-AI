"""Face recognition service with optional attendance check-in."""

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.cv.face import enroll_face, recognize_face
from app.cv.utils import face_detection_summary
from app.models.attendance import AttendanceSource
from app.models.user import User
from app.schemas.face import FaceRecognitionResponse
from app.schemas.vision_extra import FaceBox, FaceDetectResponse
from app.services.attendance_service import AttendanceService

settings = get_settings()
MAX_BYTES = settings.max_upload_size_mb * 1024 * 1024


class FaceService:
    @staticmethod
    async def recognize(
        db: Session,
        user: User,
        file: UploadFile,
        enroll: bool = False,
        replace_existing: bool = True,
        mark_attendance: bool = False,
    ) -> FaceRecognitionResponse:
        image_bytes = await FaceService._read_image(file)

        if enroll:
            result = enroll_face(user, image_bytes, replace_existing=replace_existing)
            if result["enrolled"]:
                user.face_image_path = result["image_path"]
                db.commit()
            return FaceRecognitionResponse(
                recognized=result["recognized"],
                user_id=user.id if result["enrolled"] else None,
                matched_user_email=user.email if result["enrolled"] else None,
                confidence=result["confidence"],
                face_detected=result["face_detected"],
                enrolled=result["enrolled"],
                image_path=result["image_path"],
                message=result["message"],
                annotated_image_base64=result.get("annotated_image_base64"),
            )

        result = recognize_face(user, image_bytes)
        attendance = None
        if mark_attendance and result.get("recognized"):
            attendance = AttendanceService.check_in_today(
                db,
                user,
                source=AttendanceSource.FACE_RECOGNITION,
                notes="Checked in via face recognition",
            )

        return FaceRecognitionResponse(
            recognized=result["recognized"],
            user_id=result.get("user_id"),
            matched_user_email=result.get("matched_user_email"),
            confidence=result["confidence"],
            face_detected=result["face_detected"],
            enrolled=result["enrolled"],
            image_path=result.get("image_path"),
            message=result["message"],
            annotated_image_base64=result.get("annotated_image_base64"),
            attendance=attendance,
        )

    @staticmethod
    async def detect_only(file: UploadFile) -> FaceDetectResponse:
        image_bytes = await FaceService._read_image(file)
        summary = face_detection_summary(image_bytes)
        return FaceDetectResponse(
            face_count=summary["face_count"],
            faces=[FaceBox(**f) for f in summary["faces"]],
            annotated_image_base64=summary.get("annotated_image_base64"),
        )

    @staticmethod
    async def _read_image(file: UploadFile) -> bytes:
        if not file.content_type or not file.content_type.startswith("image/"):
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail="File must be an image",
            )
        data = await file.read()
        if not data:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Empty image")
        if len(data) > MAX_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"Image exceeds {settings.max_upload_size_mb} MB limit",
            )
        return data
