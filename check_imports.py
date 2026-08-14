import sys
sys.path.insert(0, r"c:/Users/naincy/jarvish ai/backend")
out = []
try:
    import app.ai.graph as g
    out.append("GRAPH_IMPORT_OK")
except Exception as e:
    out.append(f"GRAPH_IMPORT_FAIL: {e}")
try:
    import app.ai.llm as m
    out.append(f"LLM_IMPORT_OK provider_status={m.provider_status()}")
except Exception as e:
    out.append(f"LLM_IMPORT_FAIL: {e}")
with open(r"c:/Users/naincy/jarvish ai/import_check.txt", "w", encoding="utf-8") as f:
    f.write("\n".join(out))
print("DONE")
