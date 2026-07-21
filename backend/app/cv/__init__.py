"""Computer vision package — OpenCV + DeepFace."""

from app.cv.emotion import analyze_emotion, emotion_labels
from app.cv.face import enroll_face, recognize_face
from app.cv.utils import detect_face, detect_faces, face_detection_summary

__all__ = [
    "analyze_emotion",
    "emotion_labels",
    "enroll_face",
    "recognize_face",
    "detect_face",
    "detect_faces",
    "face_detection_summary",
]
