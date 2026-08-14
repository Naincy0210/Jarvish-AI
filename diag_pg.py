"""Read-only PostgreSQL connectivity diagnostic. Writes result to a file."""
import sys, json, os
sys.path.insert(0, "C:/Users/naincy/jarvish ai/backend")
os.chdir("C:/Users/naincy/jarvish ai/backend")

out = {}
try:
    from app.core.config import get_settings
    s = get_settings()
    out["database_url"] = s.database_url
    out["postgres_host"] = s.postgres_host
    out["postgres_port"] = s.postgres_port
    out["postgres_user"] = s.postgres_user
    out["postgres_db"] = s.postgres_db
except Exception as e:
    out["settings_error"] = f"{type(e).__name__}: {e}"

# Test raw socket to localhost:5432
import socket
try:
    sk = socket.create_connection(("localhost", 5432), timeout=5)
    out["tcp_5432"] = "OPEN"
    sk.close()
except Exception as e:
    out["tcp_5432"] = f"CLOSED: {e}"

# Test psycopg2 direct connection
try:
    import psycopg2
    conn = psycopg2.connect(
        host="localhost", port=5432,
        user="jarvish", password="jarvish_secure_password",
        dbname="jarvish_ai", connect_timeout=8,
    )
    cur = conn.cursor()
    cur.execute("SELECT current_database(), current_user, version();")
    row = cur.fetchone()
    out["postgres_connect"] = "SUCCESS"
    out["db"] = row[0]
    out["user"] = row[1]
    out["version"] = row[2][:60]
    # list tables
    cur.execute("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename;")
    out["tables"] = [r[0] for r in cur.fetchall()]
    conn.close()
except Exception as e:
    out["postgres_connect"] = f"FAILED: {type(e).__name__}: {e}"

with open("C:/Users/naincy/jarvish ai/pg_result.json", "w") as f:
    json.dump(out, f, indent=2)
print(json.dumps(out, indent=2))
print("written to pg_result.json")
