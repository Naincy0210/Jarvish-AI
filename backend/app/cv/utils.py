"""Image utilities for computer vision endpoints."""

import uuid
from pathlib import Path

import cv2
import numpy as np

from app.core.config import get_settings

settings = get_settings()


def decode_image_bytes(image_bytes: bytes) -> np.ndarray:
    """Decode raw image bytes into an OpenCV BGR matrix."""
    array = np.frombuffer(image_bytes, dtype=np.uint8)
    image = cv2.imdecode(array, cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError("Invalid or unsupported image data")
    return image


def detect_face(image: np.ndarray) -> tuple[bool, tuple[int, int, int, int] | None]:
    """
    Detect a single face using OpenCV Haar cascades.
    Returns (face_found, bounding_box).
    """
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    cascade_path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    classifier = cv2.CascadeClassifier(cascade_path)
    faces = classifier.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(60, 60))
    if len(faces) == 0:
        return False, None
    x, y, w, h = max(faces, key=lambda f: f[2] * f[3])
    return True, (int(x), int(y), int(w), int(h))


def save_user_image(user_id: uuid.UUID, image_bytes: bytes, prefix: str) -> str:
    """Persist an uploaded image under uploads/faces/."""
    directory = Path(settings.face_db_path)
    directory.mkdir(parents=True, exist_ok=True)
    filename = f"{prefix}_{user_id}_{uuid.uuid4().hex[:8]}.jpg"
    path = directory / filename
    path.write_bytes(image_bytes)
    return str(path)
