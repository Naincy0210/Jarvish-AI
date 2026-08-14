"""Check whether the running server's JWT tokens decode with current .env secret."""
import json
import sys
import time
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "backend"))

BASE = "http://127.0.0.1:8000"

# 1. Login to get a real token from the running server
body = json.dumps({"email": "gemitest2@example.com", "password": "TestPass123"}).encode()
req = urllib.request.Request(BASE + "/login", data=body, method="POST")
req.add_header("Content-Type", "application/json")
with urllib.request.urlopen(req, timeout=30) as resp:
    tok = json.loads(resp.read().decode())["access_token"]
print("Token from server:", tok[:40] + "...")

# 2. Decode it in-process using current settings
from app.core.config import get_settings
from app.core.security import decode_access_token

s = get_settings()
print("Current secret key:", s.secret_key[:12] + "...")
print("Current algorithm:", s.algorithm)

payload = decode_access_token(tok)
if payload is None:
    print("DECODE FAILED with current .env secret -> server uses a DIFFERENT secret")
else:
    print("DECODE OK:", {k: payload[k] for k in ("sub", "type", "jti")})

# 3. Try directly creating a token with current secret and decode it
from app.core.security import create_access_token
import uuid
new_tok = create_access_token(subject=str(uuid.uuid4()))
p2 = decode_access_token(new_tok)
print("Self create+decode:", "OK" if p2 else "FAILED")

