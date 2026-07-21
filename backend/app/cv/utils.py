"""Image utilities for computer vision — OpenCV face detection and helpers."""

from __future__ import annotations

import base64
import logging
import uuid
from pathlib import Path
from typing import Any

import cv2
import numpy as np

from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

_face_cascade: Any = None


def _get_face_cascade():
    """Load Haar cascade when available (OpenCV 4.x)."""
    global _face_cascade
    if _face_cascade is not None:
        return _face_cascade
    if not hasattr(cv2, "CascadeClassifier"):
        return None
    cascade_path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    classifier = cv2.CascadeClassifier(cascade_path)
    if classifier.empty():
        logger.warning("Haar cascade file loaded empty")
        return None
    _face_cascade = classifier
    return _face_cascade


def decode_image_bytes(image_bytes: bytes) -> np.ndarray:
    """Decode raw image bytes into an OpenCV BGR matrix."""
    array = np.frombuffer(image_bytes, dtype=np.uint8)
    image = cv2.imdecode(array, cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError("Invalid or unsupported image data")
    return image


def encode_image_jpeg(image: np.ndarray, quality: int = 90) -> bytes:
    """Encode a BGR image to JPEG bytes."""
    ok, buffer = cv2.imencode(".jpg", image, [int(cv2.IMWRITE_JPEG_QUALITY), quality])
    if not ok:
        raise ValueError("Failed to encode image as JPEG")
    return buffer.tobytes()


def image_to_base64_jpeg(image: np.ndarray, quality: int = 85) -> str:
    """Return a base64 JPEG string (no data-URL prefix)."""
    return base64.b64encode(encode_image_jpeg(image, quality)).decode("ascii")


def detect_faces(
    image: np.ndarray,
    *,
    scale_factor: float = 1.1,
    min_neighbors: int = 5,
    min_size: tuple[int, int] = (60, 60),
) -> list[tuple[int, int, int, int]]:
    """
    Detect faces and return (x, y, w, h) boxes.

    Strategy:
      1. OpenCV Haar cascade (OpenCV 4.x)
      2. OpenCV FaceDetectorYN (OpenCV 5+) when a model is present
      3. DeepFace extract_faces fallback
    """
    boxes = _detect_haar(image, scale_factor, min_neighbors, min_size)
    if boxes:
        return boxes

    boxes = _detect_yunet(image)
    if boxes:
        return boxes

    return _detect_deepface(image)


def _detect_haar(
    image: np.ndarray,
    scale_factor: float,
    min_neighbors: int,
    min_size: tuple[int, int],
) -> list[tuple[int, int, int, int]]:
    classifier = _get_face_cascade()
    if classifier is None:
        return []
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    gray = cv2.equalizeHist(gray)
    faces = classifier.detectMultiScale(
        gray,
        scaleFactor=scale_factor,
        minNeighbors=min_neighbors,
        minSize=min_size,
    )
    return [(int(x), int(y), int(w), int(h)) for (x, y, w, h) in faces]


def _detect_yunet(image: np.ndarray) -> list[tuple[int, int, int, int]]:
    """Optional OpenCV 5 YuNet detector if model file exists."""
    if not hasattr(cv2, "FaceDetectorYN_create"):
        return []

    model_candidates = [
        Path(settings.face_db_path) / "face_detection_yunet_2023mar.onnx",
        Path(__file__).resolve().parent / "models" / "face_detection_yunet_2023mar.onnx",
    ]
    model_path = next((p for p in model_candidates if p.is_file()), None)
    if model_path is None:
        return []

    try:
        h, w = image.shape[:2]
        detector = cv2.FaceDetectorYN_create(str(model_path), "", (w, h))
        detector.setInputSize((w, h))
        _, faces = detector.detect(image)
        if faces is None:
            return []
        boxes: list[tuple[int, int, int, int]] = []
        for face in faces:
            x, y, fw, fh = map(int, face[:4])
            if fw > 0 and fh > 0:
                boxes.append((x, y, fw, fh))
        return boxes
    except Exception as exc:
        logger.warning("YuNet detection failed: %s", exc)
        return []


def _detect_deepface(image: np.ndarray) -> list[tuple[int, int, int, int]]:
    """Use DeepFace facial_area metadata when Haar/YuNet are unavailable."""
    try:
        from deepface import DeepFace

        results = DeepFace.extract_faces(
            img_path=image,
            detector_backend="opencv",
            enforce_detection=False,
            align=False,
        )
        boxes: list[tuple[int, int, int, int]] = []
        for item in results or []:
            area = item.get("facial_area") or {}
            x = int(area.get("x", 0))
            y = int(area.get("y", 0))
            w = int(area.get("w", 0))
            h = int(area.get("h", 0))
            confidence = float(item.get("confidence") or 0)
            # DeepFace may return a full-frame placeholder when no face is found
            if w > 20 and h > 20 and confidence >= 0.7:
                boxes.append((x, y, w, h))
        return boxes
    except Exception as exc:
        logger.warning("DeepFace face detection fallback failed: %s", exc)
        return []


def detect_face(image: np.ndarray) -> tuple[bool, tuple[int, int, int, int] | None]:
    """Detect the largest face. Returns (face_found, bounding_box)."""
    faces = detect_faces(image)
    if not faces:
        return False, None
    box = max(faces, key=lambda f: f[2] * f[3])
    return True, box


def crop_face(
    image: np.ndarray,
    box: tuple[int, int, int, int],
    padding: float = 0.2,
) -> np.ndarray:
    """Crop a face region with optional padding."""
    x, y, w, h = box
    pad_x = int(w * padding)
    pad_y = int(h * padding)
    x1 = max(0, x - pad_x)
    y1 = max(0, y - pad_y)
    x2 = min(image.shape[1], x + w + pad_x)
    y2 = min(image.shape[0], y + h + pad_y)
    return image[y1:y2, x1:x2].copy()


def annotate_faces(
    image: np.ndarray,
    boxes: list[tuple[int, int, int, int]],
    labels: list[str] | None = None,
    color: tuple[int, int, int] = (27, 115, 245),
) -> np.ndarray:
    """Draw bounding boxes and optional labels on a copy of the image."""
    canvas = image.copy()
    for i, (x, y, w, h) in enumerate(boxes):
        cv2.rectangle(canvas, (x, y), (x + w, y + h), color, 2)
        if labels and i < len(labels):
            label = labels[i]
            cv2.putText(
                canvas,
                label,
                (x, max(20, y - 8)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                color,
                2,
                cv2.LINE_AA,
            )
    return canvas


def save_user_image(user_id: uuid.UUID, image_bytes: bytes, prefix: str) -> str:
    """Persist an uploaded image under uploads/faces/."""
    directory = Path(settings.face_db_path)
    directory.mkdir(parents=True, exist_ok=True)
    filename = f"{prefix}_{user_id}_{uuid.uuid4().hex[:8]}.jpg"
    path = directory / filename
    path.write_bytes(image_bytes)
    return str(path)


def save_ndarray_image(user_id: uuid.UUID, image: np.ndarray, prefix: str) -> str:
    """Persist an OpenCV image matrix as JPEG under uploads/faces/."""
    return save_user_image(user_id, encode_image_jpeg(image), prefix)


def face_detection_summary(image_bytes: bytes) -> dict[str, Any]:
    """Run detection and return boxes + annotated preview (base64)."""
    image = decode_image_bytes(image_bytes)
    boxes = detect_faces(image)
    annotated = annotate_faces(
        image,
        boxes,
        labels=[f"Face {i + 1}" for i in range(len(boxes))],
    )
    return {
        "face_count": len(boxes),
        "faces": [{"x": x, "y": y, "w": w, "h": h} for x, y, w, h in boxes],
        "annotated_image_base64": image_to_base64_jpeg(annotated) if boxes else None,
    }
