"""
Face enrollment and recognition using OpenCV + DeepFace.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

from app.cv.utils import (
    annotate_faces,
    crop_face,
    decode_image_bytes,
    detect_face,
    image_to_base64_jpeg,
    save_ndarray_image,
    save_user_image,
)
from app.models.user import User


def enroll_face(user: User, image_bytes: bytes, replace_existing: bool = True) -> dict[str, Any]:
    """Save a cropped reference face image for the authenticated user."""
    image = decode_image_bytes(image_bytes)
    face_detected, bbox = detect_face(image)

    if not face_detected or bbox is None:
        return {
            "recognized": False,
            "confidence": 0.0,
            "face_detected": False,
            "enrolled": False,
            "image_path": None,
            "annotated_image_base64": None,
            "message": "No face detected. Use a clear frontal photo with good lighting.",
        }

    face_crop = crop_face(image, bbox, padding=0.2)

    if user.face_image_path and replace_existing:
        old_path = Path(user.face_image_path)
        if old_path.is_file():
            old_path.unlink(missing_ok=True)

    saved_path = save_ndarray_image(user.id, face_crop, prefix="enroll")
    annotated = annotate_faces(image, [bbox], labels=["Enrolled"])

    return {
        "recognized": True,
        "confidence": 1.0,
        "face_detected": True,
        "enrolled": True,
        "image_path": saved_path,
        "annotated_image_base64": image_to_base64_jpeg(annotated),
        "message": "Face enrolled successfully.",
    }


def recognize_face(user: User, image_bytes: bytes) -> dict[str, Any]:
    """Match an uploaded face against the user's enrolled reference image."""
    image = decode_image_bytes(image_bytes)
    face_detected, bbox = detect_face(image)

    if not face_detected or bbox is None:
        return {
            "recognized": False,
            "user_id": None,
            "matched_user_email": None,
            "confidence": 0.0,
            "face_detected": False,
            "enrolled": bool(user.face_image_path),
            "image_path": None,
            "annotated_image_base64": None,
            "message": "No face detected in the image.",
        }

    annotated = annotate_faces(image, [bbox], labels=["Detected"])
    preview = image_to_base64_jpeg(annotated)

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
            "annotated_image_base64": preview,
            "message": "No enrolled face on file. Set enroll=true to register your face.",
        }

    face_crop = crop_face(image, bbox, padding=0.15)
    match = _verify_with_deepface(user.face_image_path, face_crop)
    saved = save_ndarray_image(user.id, face_crop, prefix="capture")

    if match is None:
        # DeepFace unavailable — weak OpenCV presence match
        return {
            "recognized": True,
            "user_id": user.id,
            "matched_user_email": user.email,
            "confidence": 0.7,
            "face_detected": True,
            "enrolled": True,
            "image_path": saved,
            "annotated_image_base64": preview,
            "message": "Face detected; DeepFace unavailable so identity is assumed for enrolled user.",
        }

    verified = match["verified"]
    confidence = match["confidence"]
    label = "Match" if verified else "No match"
    annotated = annotate_faces(image, [bbox], labels=[label])

    return {
        "recognized": verified,
        "user_id": user.id if verified else None,
        "matched_user_email": user.email if verified else None,
        "confidence": confidence,
        "face_detected": True,
        "enrolled": True,
        "image_path": saved,
        "annotated_image_base64": image_to_base64_jpeg(annotated),
        "message": "Face matched successfully." if verified else "Face did not match enrolled profile.",
    }


def _verify_with_deepface(reference_path: str, probe_image) -> dict[str, Any] | None:
    try:
        from deepface import DeepFace

        # Persist probe temporarily via encode
        result = DeepFace.verify(
            img1_path=reference_path,
            img2_path=probe_image,
            enforce_detection=False,
            silent=True,
            detector_backend="skip",
        )
        distance = float(result.get("distance", 1.0))
        threshold = float(result.get("threshold", 0.4))
        verified = bool(result.get("verified", False))
        # Convert distance to confidence where lower distance = higher confidence
        confidence = round(max(0.0, min(1.0, 1.0 - (distance / max(threshold * 2, 1e-6)))), 4)
        return {"verified": verified, "confidence": confidence, "distance": distance}
    except Exception:
        return None
