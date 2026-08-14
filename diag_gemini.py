"""
Focused Gemini integration diagnostic.
Runs each step in a subprocess with a timeout so it never hangs forever.
"""
import json
import os
import subprocess
import sys
import threading
from pathlib import Path

BACKEND = Path(__file__).parent / "backend"
VENV_PY = BACKEND / ".venv" / "Scripts" / "python.exe"

STEPS = {
    "config": r"""
import sys
sys.path.insert(0, r"{backend}")
from app.core.config import get_settings
s = get_settings()
print("PROVIDER:", s.llm_provider)
print("HAS_KEY:", bool(s.gemini_api_key))
print("KEY_LEN:", len(s.gemini_api_key))
print("KEY_PREFIX:", s.gemini_api_key[:8] if s.gemini_api_key else "")
print("MODEL:", s.gemini_model)
""",
    "credentials": r"""
import sys
sys.path.insert(0, r"{backend}")
from app.ai.llm import _has_gemini_credentials, provider_status
print("HAS_GEMINI_CREDS:", _has_gemini_credentials())
print("STATUS:", provider_status())
""",
    "instantiate": r"""
import sys
sys.path.insert(0, r"{backend}")
from app.core.config import get_settings
from app.ai.llm import get_chat_model
s = get_settings()
model = get_chat_model()
print("MODEL_TYPE:", type(model).__name__)
print("MODEL_NAME:", getattr(model, "model_name", None) or getattr(model, "model", None))
""",
    "invoke": r"""
import sys
sys.path.insert(0, r"{backend}")
from app.ai.llm import invoke_llm
result = invoke_llm(
    system_prompt="You are a helpful assistant. Reply concisely.",
    user_prompt="Hello",
)
print("FALLBACK:", result.get("fallback"))
print("MODEL:", result.get("model"))
print("CONTENT_PREVIEW:", (result.get("content") or "")[:200])
print("ERROR:", result.get("error"))
""",
}


def run_step(name: str, code: str, timeout: int = 45) -> None:
    print(f"\n{'='*60}\n[{name}]\n{'='*60}")
    script = code.format(backend=str(BACKEND))
    proc = subprocess.Popen(
        [str(VENV_PY), "-c", script],
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        cwd=str(BACKEND),
    )
    lines = []
    try:
        out, _ = proc.communicate(timeout=timeout)
        lines.append(out)
    except subprocess.TimeoutExpired:
        proc.kill()
        out, _ = proc.communicate()
        lines.append(out)
        print(f"  -> TIMEOUT after {timeout}s (process killed)")
    for line in lines:
        for ln in line.splitlines():
            print(" ", ln)
    print(f"[{name}] exit code: {proc.returncode}")


if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    if which == "all":
        for name, code in STEPS.items():
            run_step(name, code)
    else:
        run_step(which, STEPS[which])

