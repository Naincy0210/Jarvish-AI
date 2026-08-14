import os
from gtts import gTTS

def text_to_speech_bytes(text: str) -> bytes:
    """
    Converts text to speech bytes using gTTS.
    """
    try:
        tts = gTTS(text=text, lang='en', slow=False)
        fp = io_BytesIO()
        tts.write_to_fp(fp)
        fp.seek(0)
        return fp.read()
    except Exception as e:
        print(f"TTS error: {e}")
        return b""

class io_BytesIO(object):
    def __init__(self):
        self.buffer = bytearray()

    def write(self, data):
        self.buffer.extend(data)

    def read(self):
        return bytes(self.buffer)

    def seek(self, offset):
        pass

