"""Deep diagnostic of Gemini integration - writes results to a file."""
import sys, json, io, traceback
sys.path.insert(0, r"c:/Users/naincy/jarvish ai/backend")

out = io.StringIO()

def log(msg):
    out.write(msg + "\n")

try:
    from app.core.config import get_settings
    s = get_settings()
    log(f"LLM_PROVIDER = {s.llm_provider!r}")
    log(f"GEMINI_API_KEY present = {bool(s.gemini_api_key)}, prefix = {s.gemini_api_key[:6]!r}")
    log(f"GEMINI_MODEL = {s.gemini_model!r}")
    log(f"OPENAI_TEMPERATURE = {s.openai_temperature}, OPENAI_MAX_TOKENS = {s.openai_max_tokens}")
except Exception:
    log("SETTINGS ERROR: " + traceback.format_exc())

# --- Check how get_chat_model instantiates and whether api_key is actually bound ---
try:
    from app.ai.llm import get_chat_model, _has_gemini_credentials
    log(f"_has_gemini_credentials() = {_has_gemini_credentials()}")
    model = get_chat_model()
    log(f"model type = {type(model).__name__}")
    log(f"model.model = {model.model!r}")
    # Check actual bound key
    for attr in ("google_api_key", "api_key", "_google_api_key"):
        if hasattr(model, attr):
            val = getattr(model, attr)
            val = val.get_secret_value() if hasattr(val, "get_secret_value") else val
            log(f"model.{attr} = {str(val)[:6]!r}... (len={len(str(val))})")
    log(f"model.max_retries = {getattr(model, 'max_retries', 'N/A')}")
    log(f"model.timeout = {getattr(model, 'timeout', 'N/A')}")
    log(f"model.max_output_tokens = {getattr(model, 'max_output_tokens', 'N/A')}")
except Exception:
    log("GET_CHAT_MODEL ERROR: " + traceback.format_exc())

# --- Check the exact instantiation kwargs path in llm.py source ---
try:
    import inspect
    import app.ai.llm as llmmod
    src = inspect.getsource(llmmod.get_chat_model)
    # Show the google branch
    lines = src.split("\n")
    in_google = False
    for i, ln in enumerate(lines):
        if 'provider == "google"' in ln:
            in_google = True
        if in_google:
            log(f"llm.py:{i+1}: {ln}")
        if in_google and ln.strip() == "" and i > 0:
            break
except Exception:
    log("SOURCE ERROR: " + traceback.format_exc())

# --- Verify what ChatGoogleGenerativeAI accepts: does it have api_key alias? ---
try:
    from langchain_google_genai import ChatGoogleGenerativeAI
    try:
        m = ChatGoogleGenerativeAI(api_key="AIzaTEST123")
        k = m.google_api_key
        k = k.get_secret_value() if hasattr(k, "get_secret_value") else k
        log(f"ChatGoogleGenerativeAI(api_key=...) -> google_api_key = {k!r}")
    except Exception as e:
        log(f"ChatGoogleGenerativeAI(api_key=...) FAILED: {e}")
    try:
        m = ChatGoogleGenerativeAI(google_api_key="AIzaTEST456")
        k = m.google_api_key
        k = k.get_secret_value() if hasattr(k, "get_secret_value") else k
        log(f"ChatGoogleGenerativeAI(google_api_key=...) -> google_api_key = {k!r}")
    except Exception as e:
        log(f"ChatGoogleGenerativeAI(google_api_key=...) FAILED: {e}")
except Exception:
    log("IMPORT CHATGOOGLE ERROR: " + traceback.format_exc())

with open(r"c:/Users/naincy/jarvish ai/diag2_result.txt", "w", encoding="utf-8") as f:
    f.write(out.getvalue())
print("DONE - results written to diag2_result.txt")
print(out.getvalue()[:2000])

