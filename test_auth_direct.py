"""Direct test of JWT creation and validation using the backend's own code."""
import sys
import json
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "backend"))

from app.core.config import get_settings
from app.core.security import create_access_token, decode_access_token
from app.core.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from sqlalchemy.orm import Session
from fastapi import HTTPException

settings = get_settings()
print(f"Settings loaded: secret_key={settings.secret_key[:15]}... llm_provider={settings.llm_provider}")

# 1. Create a token
user_id = "00000000-0000-0000-0000-000000000000"  # fake
token = create_access_token(subject=user_id)
print(f"Created token: {token[:40]}...")

# 2. Decode it
decoded = decode_access_token(token)
if decoded:
    print(f"Decoded OK: sub={decoded['sub']}, type={decoded['type']}, jti={decoded['jti']}")
else:
    print("DECODE FAILED!")
    sys.exit(1)

# 3. Try to decode token from the last login
import urllib.request
BASE = "http://127.0.0.1:8000"

# Login to get a fresh token
body = json.dumps({"email": "gemitest2@example.com", "password": "TestPass123"}).encode()
req = urllib.request.Request(BASE + "/login", data=body, method="POST")
req.add_header("Content-Type", "application/json")
with urllib.request.urlopen(req, timeout=30) as resp:
    server_token = json.loads(resp.read().decode())["access_token"]
print(f"Server token: {server_token[:40]}...")

# Decode the server token with our settings
decoded2 = decode_access_token(server_token)
if decoded2:
    print(f"Server token decoded OK: sub={decoded2['sub']}")
else:
    print("Server token DECODE FAILED with current settings!")
    # This means the server is using a different secret key
    sys.exit(1)

# 4. Try the /profile endpoint with the server token
req2 = urllib.request.Request(BASE + "/profile", method="GET")
req2.add_header("Authorization", f"Bearer {server_token}")
try:
    with urllib.request.urlopen(req2, timeout=10) as resp:
        result = json.loads(resp.read().decode())
        print(f"Profile OK: {result.get('email')}")
except urllib.error.HTTPError as e:
    error_body = json.loads(e.read().decode())
    print(f"Profile FAILED: status={e.code}, detail={error_body.get('detail')}")
    sys.exit(1)

# 5. Try the /chat endpoint
print("\n=== 5. Chat 'Hello' ===")
body = json.dumps({"message": "Hello"}).encode()
req3 = urllib.request.Request(BASE + "/chat", data=body, method="POST")
req3.add_header("Content-Type", "application/json")
req3.add_header("Authorization", f"Bearer {server_token}")
t0 = __import__('time').time()
try:
    with urllib.request.urlopen(req3, timeout=120) as resp:
        result = json.loads(resp.read().decode())
        elapsed = __import__('time').time() - t0
        print(f"Elapsed: {elapsed:.1f}s")
        print(f"model_used: {result.get('model_used')}")
        print(f"reply: {(result.get('reply') or '')[:500]}")
        print(f"fallback: {'✅ Real AI' if 'jarvish-fallback' not in str(result.get('model_used')) else '❌ Fallback!'}")
except urllib.error.HTTPError as e:
    elapsed = __import__('time').time() - t0
    error_body = json.loads(e.read().decode())
    print(f"Elapsed: {elapsed:.1f}s")
    print(f"Chat FAILED: status={e.code}, detail={error_body.get('detail')}")
    print(f"Full error: {json.dumps(error_body, indent=2)[:500]}")
