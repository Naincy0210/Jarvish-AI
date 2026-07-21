# Computer Vision & Voice

Jarvish AI Module 5 adds polished vision pipelines and a full voice assistant loop.

## Computer Vision

### Stack
- **OpenCV** — face detection (Haar cascade), crop, annotate
- **DeepFace** — emotion classification + face verification
- Fallbacks when DeepFace is unavailable

### Emotions
Supported UI labels:

| ID | Label |
|----|-------|
| `happy` | Happy |
| `neutral` | Neutral |
| `sad` | Sad |
| `angry` | Angry |
| `surprised` | Surprised |

### Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/emotion` | Detect emotion + log to PostgreSQL |
| `GET` | `/emotions/labels` | Label list + colors for the indicator |
| `POST` | `/face-detect` | Bounding boxes + annotated preview |
| `POST` | `/face-recognition` | Enroll or verify identity |
| `GET` | `/attendance` | Recent attendance rows |
| `POST` | `/attendance/check-in` | Manual present mark |

`POST /face-recognition` form fields:
- `enroll` — save reference face
- `mark_attendance` — on match, write today's attendance (`source=face_recognition`)

---

## Voice Assistant

### Flow

```
Speech audio
   ↓ Whisper STT (local or OpenAI API)
Transcript
   ↓ LangGraph chat (Module 4)
Tutor reply
   ↓ Google TTS (gTTS)
MP3 audio
```

### Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/voice/stt` | Audio → text |
| `POST` | `/voice/tts` | Text → base64 MP3 |
| `POST` | `/voice/tts/raw` | Text → raw `audio/mpeg` |
| `POST` | `/voice/chat` | Full STT → chat → TTS loop |

### STT engines
1. **OpenAI Whisper API** when `OPENAI_API_KEY` is set (recommended)
2. **Local `openai-whisper`** model (`WHISPER_MODEL=base` by default) — needs ffmpeg

### TTS
Uses **gTTS** (Google Text-to-Speech). Configure:

```env
TTS_LANGUAGE=en
TTS_SLOW=false
WHISPER_MODEL=base
```

### Example voice chat

```bash
curl -X POST http://localhost:8000/voice/chat \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@question.webm" \
  -F "return_audio=true"
```

Response includes `transcript`, `reply`, and `audio_base64` (MP3).

---

## Files

| Path | Role |
|------|------|
| `backend/app/cv/` | Detection, emotion, recognition |
| `backend/app/voice/stt.py` | Whisper transcription |
| `backend/app/voice/tts.py` | Google TTS |
| `backend/app/voice/assistant.py` | Voice chat orchestrator |
| `backend/app/services/attendance_service.py` | Check-in logic |
