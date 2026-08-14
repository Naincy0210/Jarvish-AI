"""Clean end-to-end test: register → login → chat 'Hello' against running server."""
import json
import time
import urllib.request
import urllib.error

BASE = "http://127.0.0.1:8000"
EMAIL = f"e2e_{int(time.time())}@example.com"
PASSWORD = "TestPass123"


def post(path, body, token=None, timeout=300):
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode(), method="POST")
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    return urllib.request.urlopen(req, timeout=timeout)


def get(path, token, timeout=30):
    req = urllib.request.Request(BASE + path, method="GET")
    req.add_header("Authorization", f"Bearer {token}")
    return urllib.request.urlopen(req, timeout=timeout)


print("=== 1. Register ===")
try:
    with post("/register", {"email": EMAIL, "password": PASSWORD, "full_name": "E2E Test"}) as resp:
        print("status=", resp.status)
except urllib.error.HTTPError as e:
    print("status=", e.code, json.loads(e.read().decode()))

print("=== 2. Login ===")
t0 = time.time()
with post("/login", {"email": EMAIL, "password": PASSWORD}) as resp:
    token = json.loads(resp.read().decode())["access_token"]
print(f"status=200, token len={len(token)}, elapsed={time.time()-t0:.1f}s")

print("=== 3. Profile ===")
try:
    with get("/profile", token) as resp:
        print("status=", resp.status, "email=", json.loads(resp.read().decode()).get("email"))
except urllib.error.HTTPError as e:
    print("status=", e.code, json.loads(e.read().decode()))

print("=== 4. Chat 'Hello' ===")
t0 = time.time()
try:
    with post("/chat", {"message": "Hello"}, token=token) as resp:
        result = json.loads(resp.read().decode())
        elapsed = time.time() - t0
        print(f"status=200, elapsed={elapsed:.1f}s")
        print("model_used=", result.get("model_used"))
        print("tokens_used=", result.get("tokens_used"))
        reply = result.get("reply") or ""
        print("reply[:400]=", reply[:400])
        model = str(result.get("model_used") or "")
        if "fallback" in model or "jarvish-fallback" in model:
            print("\n>>> RESULT: FALLBACK (offline tutoring mode)")
        elif "gemini" in model.lower():
            print("\n>>> RESULT: REAL GEMINI RESPONSE")
        else:
            print("\n>>> RESULT: UNKNOWN MODEL:", model)
except urllib.error.HTTPError as e:
    elapsed = time.time() - t0
    body = json.loads(e.read().decode())
    print(f"status={e.code}, elapsed={elapsed:.1f}s")
    print("detail=", body.get("detail"))
    print("\n>>> RESULT: HTTP ERROR during chat (Gemini likely quota-blocked)")
