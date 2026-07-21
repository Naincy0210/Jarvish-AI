"""Voice package — Whisper STT and Google TTS."""

from app.voice.assistant import VoiceService
from app.voice.stt import transcribe_audio
from app.voice.tts import synthesize_speech

__all__ = ["VoiceService", "transcribe_audio", "synthesize_speech"]
