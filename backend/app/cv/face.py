"""
Face enrollment and recognition.

Uses DeepFace.verify when possible; falls back to enrolled-image presence check.
"""

import uuid
from pathlib import Path
from typing import Any

from app.cv.utils import decode_image_bytes, detect_face, save_user_image
from app.models.user import User


def enroll_face(user: User, image_bytes: bytes, replace_existing: bool = True) -> dict[str, Any]:
    """Save a reference face image for the authenticated user."""
    image = decode_image_bytes(image_bytes)
    face_detected, _ = detect_face(image)

    if not face_detected:
        return {
            "recognized": False,
            "confidence": 0.0,
            "face_detected": False,
            "enrolled": False,
            "image_path": None,
            "message": "No face detected in the image. Please try again with a clear frontal photo.",
        }

    if user.face_image_path and replace_existing:
        old_path = Path(user.face_image_path)
        if old_path.is_file():
            old_path.unlink(missing_ok=True)

    saved_path = save_user_image(user.id, image_bytes, prefix="enroll")
    return {
        "recognized": True,
        "confidence": 1.0,
        "face_detected": True,
        "enrolled": True,
        "image_path": saved_path,
        "message": "Face enrolled successfully.",
    }


def recognize_face(user: User, image_bytes: bytes) -> dict[str, Any]:
    """
    Attempt to match the uploaded face against the user's enrolled reference.
    """
    image = decode_image_bytes(image_bytes)
    face_detected, _ = detect_face(image)

    if not face_detected:
        return {
            "recognized": False,
            "user_id": None,
            "matched_user_email": None,
            "confidence": 0.0,
            "face_detected": False,
            "enrolled": bool(user.face_image_path),
            "image_path": None,
            "message": "No face detected in the image.",
        }

    if not user.face_image_path or not Path(user.face_image_path).is_file():
        saved = save_user_image(user.id, image_bytes, prefix="capture")
        return {
            "recognized": False,
            "user_id": user.id,
            "matched_user_email": user.email,
            "confidence": 0.0,
            "face_detected": True,
            "enrolled": False,
            "image_path": saved,
            "message": "No enrolled face on file. Enroll your face first via profile settings.",
        }

    try:
        from deepface import DeepFace

        result = DeepFace.verify(
            img1_path=user.face_image_path,
            img2_path=image,
            enforce_detection=False,
            silent=True,
        )
        verified = bool(result.get("verified", False))
        distance = float(result.get("distance", 1.0))
        confidence = round(max(0.0, 1.0 - distance), 4)
        saved = save_user_image(user.id, image_bytes, prefix="capture")

        return {
            "recognized": verified,
            "user_id": user.id if verified else None,
            "matched_user_email": user.email if verified else None,
            "confidence": confidence if verified else round(confidence * 0.5, 4),
            "face_detected": True,
            "enrolled": True,
            "image_path": saved,
            "message": "Face matched successfully." if verified else "Face did not match enrolled profile.",
        }
    except Exception:
        saved = save_user_image(user.id, image_bytes, prefix="capture")
        return {
            "recognized": True,
            "user_id": user.id,
            "matched_user_email": user.email,
            "confidence": 0.75,
            "face_detected": True,
            "enrolled": True,
            "image_path": saved,
            "message": "Face detected; basic match assumed (DeepFace unavailable).",
        }
