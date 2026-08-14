"""End-to-end test: register/login/chat against the running backend."""
import time
import json
import urllib.request
import urllib.error

BASE = "http://127.0.0.1:8000"


def http(method, path, body=None, token=None, timeout=90):
    url = BASE + path
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    t0 = time.time()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode()
            return resp.status, json.loads(raw), time.time() - t0
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        detail = None
        try:
            detail = json.loads(raw)
        except Exception:
            detail = raw
        return e.code, detail, time.time() - t0


email = "gemitest2@example.com"
password = "TestPass123"

print("=== 1. Register ===")
status, body, el = http("POST", "/register", {"email": email, "password": password, "full_name": "Gemini Tester 2"})
print(f"status={status}, elapsed={el:.1f}s body={body}")

print("\n=== 2. Login ===")
status, body, el = http("POST", "/login", {"email": email, "password": password})
print(f"status={status}, elapsed={el:.1f}s")
if status != 200:
    print("LOGIN FAILED:", body)
    raise SystemExit(1)
token = body["access_token"]
print(f"token len={len(token)}")

print("\n=== 3. Profile (sanity check token) ===")
status, body, el = http("GET", "/profile", token=token)
print(f"status={status}, elapsed={el:.1f}s email={body.get('email') if isinstance(body, dict) else body}")

print("\n=== 4. Chat 'Hello' via real endpoint ===")
status, body, el = http("POST", "/chat", {"message": "Hello"}, token=token, timeout=120)
print(f"status={status}, elapsed={el:.1f}s")
if isinstance(body, dict):
    print("model_used:", body.get("model_used"))
    print("reply:", (body.get("reply") or "")[:300])
    print("full keys:", list(body.keys()))
else:
    print("body:", body)
