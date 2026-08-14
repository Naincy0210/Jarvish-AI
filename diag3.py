"""Test multiple Gemini models via REST API and write results to file."""
import sys, json, io, traceback
sys.path.insert(0, r"c:/Users/naincy/jarvish ai/backend")
from app.core.config import get_settings
import urllib.request, urllib.error

s = get_settings()
out = io.StringIO()

def log(msg):
    out.write(msg + "\n")
    print(msg)

models = [
    "gemini-2.0-flash-lite",
    "gemini-2.0-flash-lite-001",
    "gemini-2.0-flash-001",
    "gemini-flash-lite-latest",
    "gemini-flash-latest",
    "gemini-2.5-flash-lite",
]

for model in models:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={s.gemini_api_key}"
    body = json.dumps({"contents": [{"parts": [{"text": "Reply with exactly: HELLO_FROM_GEMINI"}]}]}).encode()
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode())
            text = data.get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text", "")
            log(f"{model}: SUCCESS -> {text[:100]}")
    except urllib.error.HTTPError as e:
        err_body = e.read().decode()
        try:
            err_data = json.loads(err_body)
            msg = err_data.get("error", {}).get("message", e.reason)
        except Exception:
            msg = err_body[:150]
        log(f"{model}: HTTP {e.code} -> {msg[:200]}")
    except Exception as e:
        log(f"{model}: ERROR -> {type(e).__name__}: {str(e)[:150]}")

with open(r"c:/Users/naincy/jarvish ai/diag3_result.txt", "w", encoding="utf-8") as f:
    f.write(out.getvalue())
print("DONE")

