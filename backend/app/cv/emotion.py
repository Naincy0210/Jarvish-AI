"""
Emotion analysis pipeline using OpenCV + DeepFace.

Supported labels: happy, neutral, sad, angry, surprised
"""

from __future__ import annotations

from typing import Any

from app.cv.utils import (
    annotate_faces,
    crop_face,
    decode_image_bytes,
    detect_face,
    image_to_base64_jpeg,
)
from app.models.emotion_log import EmotionType

SUPPORTED_EMOTIONS = (
    EmotionType.HAPPY,
    EmotionType.NEUTRAL,
    EmotionType.SAD,
    EmotionType.ANGRY,
    EmotionType.SURPRISED,
)


def analyze_emotion(image_bytes: bytes, *, include_preview: bool = False) -> dict[str, Any]:
    """
    Analyze emotion from image bytes.

    Returns:
        emotion, confidence, raw_scores, face_detected, bbox, method,
        optional annotated_image_base64
    """
    image = decode_image_bytes(image_bytes)
    face_detected, bbox = detect_face(image)

    if not face_detected or bbox is None:
        return {
            "emotion": EmotionType.NEUTRAL,
            "confidence": 0.0,
            "raw_scores": {},
            "face_detected": False,
            "bbox": None,
            "method": "opencv",
            "annotated_image_base64": None,
        }

    analysis = _analyze_with_deepface(image, bbox)
    if analysis is None:
        analysis = _neutral_fallback()

    result: dict[str, Any] = {
        "emotion": analysis["emotion"],
        "confidence": analysis["confidence"],
        "raw_scores": analysis["raw_scores"],
        "face_detected": True,
        "bbox": {"x": bbox[0], "y": bbox[1], "w": bbox[2], "h": bbox[3]},
        "method": analysis["method"],
        "annotated_image_base64": None,
    }

    if include_preview:
        label = f"{result['emotion'].value} ({result['confidence']:.0%})"
        annotated = annotate_faces(image, [bbox], labels=[label])
        result["annotated_image_base64"] = image_to_base64_jpeg(annotated)

    return result


def _analyze_with_deepface(image, bbox) -> dict[str, Any] | None:
    try:
        from deepface import DeepFace

        face_crop = crop_face(image, bbox, padding=0.15)
        result = DeepFace.analyze(
            img_path=face_crop,
            actions=["emotion"],
            enforce_detection=False,
            silent=True,
            detector_backend="skip",
        )
        if isinstance(result, list):
            result = result[0]

        scores = result.get("emotion", {})
        if not scores:
            return None

        # Normalize onto our five labels
        mapped_scores = _normalize_scores(scores)
        dominant = max(mapped_scores, key=mapped_scores.get)
        confidence = float(mapped_scores[dominant]) / 100.0

        return {
            "emotion": EmotionType(dominant),
            "confidence": round(min(max(confidence, 0.0), 1.0), 4),
            "raw_scores": mapped_scores,
            "method": "deepface",
        }
    except Exception:
        return None


def _normalize_scores(scores: dict) -> dict[str, float]:
    """Map DeepFace seven emotions onto Jarvish's five labels."""
    lower = {str(k).lower(): float(v) for k, v in scores.items()}
    mapped = {
        "happy": lower.get("happy", 0.0),
        "neutral": lower.get("neutral", 0.0),
        "sad": lower.get("sad", 0.0),
        "angry": lower.get("angry", 0.0) + lower.get("disgust", 0.0) * 0.5,
        "surprised": lower.get("surprise", 0.0)
        + lower.get("surprised", 0.0)
        + lower.get("fear", 0.0) * 0.4,
    }
    total = sum(mapped.values()) or 1.0
    return {k: round(v / total * 100.0, 2) for k, v in mapped.items()}


def _neutral_fallback() -> dict[str, Any]:
    """OpenCV-only fallback when DeepFace is unavailable."""
    scores = {
        "happy": 20.0,
        "neutral": 55.0,
        "sad": 10.0,
        "angry": 8.0,
        "surprised": 7.0,
    }
    return {
        "emotion": EmotionType.NEUTRAL,
        "confidence": 0.55,
        "raw_scores": scores,
        "method": "opencv-fallback",
    }


def emotion_labels() -> list[dict[str, str]]:
    """Public label list for UI emotion indicators."""
    colors = {
        EmotionType.HAPPY: "#22c55e",
        EmotionType.NEUTRAL: "#64748b",
        EmotionType.SAD: "#3b82f6",
        EmotionType.ANGRY: "#ef4444",
        EmotionType.SURPRISED: "#f59e0b",
    }
    return [
        {"id": e.value, "label": e.value.capitalize(), "color": colors[e]}
        for e in SUPPORTED_EMOTIONS
    ]
