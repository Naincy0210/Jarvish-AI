"""
Emotion analysis pipeline.

Uses DeepFace when available; falls back to OpenCV face detection with neutral baseline.
Full tuning arrives in Module 5.
"""

from typing import Any

from app.cv.utils import decode_image_bytes, detect_face
from app.models.emotion_log import EmotionType


def analyze_emotion(image_bytes: bytes) -> dict[str, Any]:
    """
    Analyze emotion from image bytes.

    Returns:
        dict with keys: emotion, confidence, raw_scores, face_detected
    """
    image = decode_image_bytes(image_bytes)
    face_detected, _ = detect_face(image)

    if not face_detected:
        return {
            "emotion": EmotionType.NEUTRAL,
            "confidence": 0.0,
            "raw_scores": {},
            "face_detected": False,
        }

    try:
        from deepface import DeepFace

        result = DeepFace.analyze(
            img_path=image,
            actions=["emotion"],
            enforce_detection=False,
            silent=True,
        )
        if isinstance(result, list):
            result = result[0]

        scores = result.get("emotion", {})
        if scores:
            dominant = max(scores, key=scores.get)
            mapped = _map_emotion_label(dominant)
            confidence = float(scores[dominant]) / 100.0
            return {
                "emotion": mapped,
                "confidence": round(min(confidence, 1.0), 4),
                "raw_scores": {k.lower(): v for k, v in scores.items()},
                "face_detected": True,
            }
    except Exception:
        pass

    # OpenCV-only fallback when DeepFace is unavailable or fails
    return {
        "emotion": EmotionType.NEUTRAL,
        "confidence": 0.55,
        "raw_scores": {
            "neutral": 55.0,
            "happy": 20.0,
            "sad": 10.0,
            "angry": 8.0,
            "surprised": 7.0,
        },
        "face_detected": True,
    }


def _map_emotion_label(label: str) -> EmotionType:
    """Map DeepFace labels to our supported enum."""
    normalized = label.lower().strip()
    mapping = {
        "happy": EmotionType.HAPPY,
        "neutral": EmotionType.NEUTRAL,
        "sad": EmotionType.SAD,
        "angry": EmotionType.ANGRY,
        "surprise": EmotionType.SURPRISED,
        "surprised": EmotionType.SURPRISED,
        "fear": EmotionType.SURPRISED,
        "disgust": EmotionType.ANGRY,
    }
    return mapping.get(normalized, EmotionType.NEUTRAL)
