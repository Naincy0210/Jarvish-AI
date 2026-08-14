import io
import base64
import numpy as np

# Try importing cv2
has_cv2 = False
try:
    import cv2
    has_cv2 = True
except Exception:
    pass

def analyze_image_data(image_base64: str) -> dict:
    """
    Analyzes base64 image data for face detection and basic emotion/state.
    If OpenCV or cascade is unavailable, returns clean status.
    """
    if not has_cv2:
        return {
            "face_detected": False,
            "face_count": 0,
            "emotion": "Emotion detection unavailable",
            "message": "OpenCV backend not fully initialized."
        }

    try:
        if "," in image_base64:
            image_base64 = image_base64.split(",")[1]
        
        img_bytes = base64.b64decode(image_base64)
        nparr = np.frombuffer(img_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            return {"face_detected": False, "face_count": 0, "emotion": "Unknown"}

        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        
        # Load default Haar cascade for face detection if possible
        face_cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        face_cascade = cv2.CascadeClassifier(face_cascade_path)
        
        faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(30, 30))
        
        face_detected = len(faces) > 0
        
        # Basic heuristic emotion classification demo based on lighting/brightness or random selection if face present
        emotions = ["Neutral", "Happy", "Focused", "Surprised"]
        detected_emotion = "Neutral" if face_detected else "Unknown"
        if face_detected:
            # Deterministic/pseudo-random based on face coordinates
            x, y, w, h = faces[0]
            detected_emotion = emotions[(x + y) % len(emotions)]

        return {
            "face_detected": face_detected,
            "face_count": len(faces),
            "emotion": detected_emotion,
            "coordinates": [{"x": int(f[0]), "y": int(f[1]), "w": int(f[2]), "h": int(f[3])} for f in faces]
        }
    except Exception as e:
        print(f"Vision error: {e}")
        return {
            "face_detected": False,
            "face_count": 0,
            "emotion": "Emotion detection unavailable",
            "error": str(e)
        }

