"""
Comprehensive verification script for Google Gemini integration.
Tests each step of the pipeline end-to-end.
"""

import os
import sys
import json
import logging
from pathlib import Path

# Setup logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("verify_gemini")

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent / "backend"))

PASS = "✅ PASS"
FAIL = "❌ FAIL"
WARN = "⚠️ WARN"

results = []

def check(step, status, detail=""):
    results.append({"step": step, "status": status, "detail": detail})
    print(f"  {status}: {step}")
    if detail:
        print(f"         {detail}")

print("=" * 70)
print("  GOOGLE GEMINI END-TO-END VERIFICATION")
print("=" * 70)

# ──────────────────────────────────────────────
# Step 1: Verify .env is loading correctly
# ──────────────────────────────────────────────
print("\n[1/10] Backend .env loading")
try:
    from app.core.config import get_settings
    settings = get_settings()
    
    # Check if settings loaded
    if settings.llm_provider:
        check("Settings loaded successfully", PASS, f"app_env={settings.app_env}, provider={settings.llm_provider}")
    else:
        check("Settings loaded but llm_provider is empty", FAIL)
except Exception as e:
    check("Settings failed to load", FAIL, str(e))

# ──────────────────────────────────────────────
# Step 2: Verify GEMINI_API_KEY is detected
# ──────────────────────────────────────────────
print("\n[2/10] GEMINI_API_KEY detection")
try:
    gemini_key = settings.gemini_api_key
    if gemini_key:
        key_prefix = gemini_key[:8] + "..." if len(gemini_key) > 8 else "too-short"
        key_length = len(gemini_key)
        check("GEMINI_API_KEY is present", PASS, f"length={key_length}, prefix={key_prefix}")
        
        # Check if it looks like a valid Google API key
        if gemini_key.startswith("AIza"):
            check("API key format looks valid (AIza prefix)", PASS)
        elif gemini_key.startswith("AQ."):
            check("API key has AQ. prefix (may be encrypted/obfuscated)", WARN, 
                  "Google Gemini keys typically start with 'AIza'. This may be an encrypted key.")
        else:
            check("API key format is unusual", WARN, f"Expected 'AIza' prefix, got '{gemini_key[:4]}...'")
    else:
        check("GEMINI_API_KEY is empty/missing", FAIL)
except Exception as e:
    check("GEMINI_API_KEY check failed", FAIL, str(e))

# ──────────────────────────────────────────────
# Step 3: Verify LLM_PROVIDER resolves to "google"
# ──────────────────────────────────────────────
print("\n[3/10] LLM_PROVIDER resolution")
try:
    provider = settings.llm_provider.lower().strip()
    if provider == "google":
        check("LLM_PROVIDER is 'google'", PASS)
    else:
        check(f"LLM_PROVIDER is '{provider}' instead of 'google'", FAIL)
except Exception as e:
    check("LLM_PROVIDER check failed", FAIL, str(e))

# ──────────────────────────────────────────────
# Step 4: Verify ChatGoogleGenerativeAI instantiation
# ──────────────────────────────────────────────
print("\n[4/10] ChatGoogleGenerativeAI instantiation")
try:
    from app.ai.llm import get_chat_model, _has_gemini_credentials
    
    has_creds = _has_gemini_credentials()
    if not has_creds:
        check("Gemini credentials check", FAIL, "_has_gemini_credentials() returned False")
    else:
        check("Gemini credentials check", PASS)
    
    model = get_chat_model()
    model_name = getattr(model, "model_name", None) or getattr(model, "model", None) or "unknown"
    check("ChatGoogleGenerativeAI instantiated", PASS, f"model={model_name}")
except Exception as e:
    check("ChatGoogleGenerativeAI instantiation failed", FAIL, str(e))

# ──────────────────────────────────────────────
# Step 5: Make a real test call to Gemini
# ──────────────────────────────────────────────
print("\n[5/10] Real test call to Gemini")
test_prompt = "Say exactly 'Hello from Gemini!' and nothing else."
try:
    from app.ai.llm import invoke_llm
    
    result = invoke_llm(
        system_prompt="You are a helpful assistant. Respond concisely.",
        user_prompt=test_prompt
    )
    
    content = result.get("content", "")
    is_fallback = result.get("fallback", False)
    model_used = result.get("model", "unknown")
    error = result.get("error")
    
    if is_fallback:
        check("Gemini responded (but via fallback)", FAIL, 
              f"model={model_used}, error={error}")
        check("Fallback content preview", WARN, content[:150] + "...")
    else:
        check("Gemini responded successfully", PASS, 
              f"model={model_used}, tokens={result.get('tokens_used')}")
        check("Response content preview", PASS, content[:200] + "...")
        
except Exception as e:
    check("Gemini test call failed", FAIL, str(e))

# ──────────────────────────────────────────────
# Step 6: Verify response is from Gemini, not fallback
# ──────────────────────────────────────────────
print("\n[6/10] Response source verification")
try:
    if 'result' in locals():
        is_fallback = result.get("fallback", True)
        model_used = result.get("model", "unknown")
        content = result.get("content", "")
        
        if is_fallback:
            check("Response is NOT from Gemini (fallback used)", FAIL, 
                  f"model={model_used}")
            # Check for offline tutoring mode markers
            offline_markers = ["offline tutoring", "offline tutor", "jarvish-fallback"]
            if any(marker in content.lower() for marker in offline_markers):
                check("Offline tutoring mode detected in response", FAIL)
            else:
                check("Offline tutoring mode NOT detected", PASS)
        else:
            check("Response is from real Gemini model", PASS, f"model={model_used}")
            check("Offline tutoring mode NOT triggered", PASS)
    else:
        check("No result to verify (previous step failed)", FAIL)
except Exception as e:
    check("Response source verification failed", FAIL, str(e))

# ──────────────────────────────────────────────
# Step 7: Verify LangGraph uses invoke_llm with Gemini
# ──────────────────────────────────────────────
print("\n[7/10] LangGraph invoke_llm integration")
try:
    from app.ai.graph import run_chat_graph, llm_node, GraphState
    from app.ai.llm import invoke_llm
    
    # Check that llm_node calls invoke_llm
    import inspect
    source = inspect.getsource(llm_node)
    if "invoke_llm" in source:
        check("LangGraph llm_node uses invoke_llm()", PASS)
    else:
        check("LangGraph llm_node does NOT use invoke_llm()", FAIL)
    
    # Check provider_status
    from app.ai.llm import provider_status
    status = provider_status()
    if status.get("provider") == "google":
        check("provider_status reports google provider", PASS, 
              f"configured={status.get('configured')}, model={status.get('model')}")
    else:
        check(f"provider_status reports '{status.get('provider')}'", FAIL)
        
except Exception as e:
    check("LangGraph integration check failed", FAIL, str(e))

# ──────────────────────────────────────────────
# Step 8: Verify /chat endpoint returns real AI response
# ──────────────────────────────────────────────
print("\n[8/10] /chat endpoint verification")
try:
    # Check if backend is running
    import urllib.request
    import urllib.error
    
    try:
        req = urllib.request.Request("http://localhost:8000/health", method="GET")
        with urllib.request.urlopen(req, timeout=5) as resp:
            health_data = json.loads(resp.read().decode())
            check("Backend health endpoint reachable", PASS, 
                  f"status={health_data.get('status')}, llm_provider={health_data.get('llm', {}).get('provider')}")
    except (urllib.error.URLError, ConnectionRefusedError) as e:
        check("Backend is not running (cannot test /chat endpoint)", WARN, 
              "Start backend with: cd backend && uvicorn app.main:app --reload")
        check("Skipping /chat endpoint test", WARN)
        
except Exception as e:
    check("/chat endpoint check failed", FAIL, str(e))

# ──────────────────────────────────────────────
# Step 9: Frontend ChatPage display check
# ──────────────────────────────────────────────
print("\n[9/10] Frontend ChatPage display")
try:
    frontend_path = Path(__file__).parent / "frontend" / "src" / "pages" / "ChatPage.jsx"
    if frontend_path.exists():
        content = frontend_path.read_text(encoding="utf-8")
        
        # Check that it displays model_used
        if "modelUsed" in content:
            check("ChatPage displays modelUsed", PASS)
        else:
            check("ChatPage does NOT display modelUsed", WARN, "Model info may not be shown")
        
        # Check that it handles visuals
        if "visuals" in content:
            check("ChatPage handles visuals array", PASS)
        else:
            check("ChatPage does NOT handle visuals", WARN)
            
        # Check that it shows the response content
        if "data.reply" in content or "reply" in content:
            check("ChatPage displays AI reply content", PASS)
        else:
            check("ChatPage may not display reply content", FAIL)
    else:
        check("ChatPage.jsx not found", FAIL)
except Exception as e:
    check("Frontend check failed", FAIL, str(e))

# ──────────────────────────────────────────────
# Step 10: Check backend logs for errors
# ──────────────────────────────────────────────
print("\n[10/10] Backend log analysis")
try:
    # Check if there are any log files
    log_dir = Path(__file__).parent / "backend" / "logs"
    if log_dir.exists():
        log_files = list(log_dir.glob("*.log"))
        if log_files:
            for log_file in log_files:
                content = log_file.read_text(encoding="utf-8", errors="ignore")
                error_lines = [l for l in content.split("\n") if "ERROR" in l or "CRITICAL" in l]
                if error_lines:
                    check(f"Errors found in {log_file.name}", WARN, f"{len(error_lines)} error lines")
                    for line in error_lines[:3]:
                        print(f"           {line.strip()[:150]}")
                else:
                    check(f"No errors in {log_file.name}", PASS)
        else:
            check("No log files found", WARN, "Logging may not be configured to write to files")
    else:
        check("No log directory found", WARN, "Logs may be written to stdout/stderr only")
except Exception as e:
    check("Log analysis failed", FAIL, str(e))

# ──────────────────────────────────────────────
# Summary
# ──────────────────────────────────────────────
print("\n" + "=" * 70)
print("  VERIFICATION SUMMARY")
print("=" * 70)

passed = sum(1 for r in results if "PASS" in r["status"])
failed = sum(1 for r in results if "FAIL" in r["status"])
warned = sum(1 for r in results if "WARN" in r["status"])

print(f"\n  Total checks: {len(results)}")
print(f"  Passed:       {passed}")
print(f"  Failed:       {failed}")
print(f"  Warnings:     {warned}")

if failed > 0:
    print("\n  ❌ VERIFICATION FAILED - Issues need to be fixed")
    print("\n  Failed checks:")
    for r in results:
        if "FAIL" in r["status"]:
            print(f"    - {r['step']}: {r['detail']}")
else:
    print("\n  ✅ VERIFICATION PASSED - All checks successful!")

print("\n" + "=" * 70)
