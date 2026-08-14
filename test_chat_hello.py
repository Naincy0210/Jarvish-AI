"""Focused test: register -> login -> chat 'Hello', capture the exact status + body."""
import json
import time
import urllib.request
import urllib.error

BASE = "http://127.0.0.1:8000"
EMAIL = f"hello_{int(time.time())}@example.com"
PASSWORD = "TestPass123"


def post(path, body, token=None):
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode(), method="POST")
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    return urllib.request.urlopen(req, timeout=90)


print("=== Register ===")
try:
    with post("/register", {"email": EMAIL, "password": PASSWORD, "full_name": "Hello Tester"}) as resp:
        print("status=", resp.status)
except urllib.error.HTTPError as e:
    print("register status=", e.code, json.loads(e.read().decode()))

print("=== Login ===")
with post("/login", {"email": EMAIL, "password": PASSWORD}) as resp:
    token = json.loads(resp.read().decode())["access_token"]
print("status=200, token len=", len(token))

print("=== Chat 'Hello' ===")
t0 = time.time()
try:
    with post("/chat", {"message": "Hello"}, token=token) as resp:
        result = json.loads(resp.read().decode())
        elapsed = time.time() - t0
        print(f"status=200 elapsed={elapsed:.1f}s")
        print("model_used=", result.get("model_used"))
        print("reply=", (result.get("reply") or "")[:300])
except urllib.error.HTTPError as e:
    elapsed = time.time() - t0
    body = json.loads(e.read().decode())
    print(f"HTTP status={e.code} elapsed={elapsed:.1f}s")
    print("detail=", body.get("detail"))

print("\nDONE")
