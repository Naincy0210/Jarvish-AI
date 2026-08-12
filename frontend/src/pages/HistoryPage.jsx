import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, MessageSquare, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";
import { fetchChatHistory } from "../services/api";
import LoadingSpinner from "../components/common/LoadingSpinner";

const SESSION_KEY = "jarvish-chat-session";

function getErr(e) { const d = e?.response?.data?.detail; return typeof d === "string" ? d : e?.message || "Could not load history."; }
function fmtDate(v) { if (!v) return ""; try { return new Date(v).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }); } catch { return String(v); } }

export default function HistoryPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const pageSize = 50;

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true); setError(null);
      try {
        const data = await fetchChatHistory({ page, pageSize });
        if (cancelled) return;
        setItems(data.items || []); setTotal(data.total || 0);
      } catch (err) { if (cancelled) return; const m = getErr(err); setError(m); toast.error(m); }
      finally { if (!cancelled) setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, [page]);

  const sessions = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      if (!map.has(item.session_id)) map.set(item.session_id, { sessionId: item.session_id, messages: [], latestAt: item.created_at });
      map.get(item.session_id).messages.push(item);
    }
    return Array.from(map.values());
  }, [items]);

  function openSession(sid) { sessionStorage.setItem(SESSION_KEY, sid); navigate("/chat"); }
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => navigate("/chat")} className="btn-ghost !px-2"><ArrowLeft size={18} /></button>
          <div><h2 className="font-display text-xl font-bold text-white">History</h2><p className="text-xs text-jarvis-text-dim">Past conversations with J.A.R.V.I.S</p></div>
        </div>
        {loading ? <div className="card p-6"><LoadingSpinner label="Loading history…" /></div>
          : error ? <div className="card p-4 text-sm text-jarvis-red" role="alert">{error}</div>
          : sessions.length === 0 ? (
            <div className="card flex h-48 flex-col items-center justify-center gap-3 text-sm text-jarvis-text-dim">
              <MessageSquare size={24} className="text-jarvis-muted" /><p>No conversations yet.</p>
              <button type="button" className="btn-primary !py-2 text-xs" onClick={() => navigate("/chat")}>Start chatting</button>
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((s) => {
                const preview = s.messages.find((m) => m.role === "user")?.message || s.messages[0]?.message || "Conversation";
                const count = s.messages.length;
                return (
                  <article key={s.sessionId} className="card group cursor-pointer p-4 transition hover:border-jarvis-cyan/30" onClick={() => openSession(s.sessionId)}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-jarvis-text">{preview}</p>
                        <p className="mt-1 hud-text">{fmtDate(s.latestAt)} · {count} message{count === 1 ? "" : "s"}</p>
                        <ul className="mt-3 space-y-1 border-t border-jarvis-border pt-3">
                          {s.messages.slice(0, 3).map((msg) => (
                            <li key={msg.id} className="truncate text-xs text-jarvis-text-dim">
                              <span className="font-medium text-jarvis-muted">{msg.role}:</span> {msg.message}
                            </li>
                          ))}
                          {s.messages.length > 3 && <li className="text-xs text-jarvis-muted">+{s.messages.length - 3} more…</li>}
                        </ul>
                      </div>
                      <ChevronRight size={16} className="mt-1 shrink-0 text-jarvis-muted transition group-hover:text-jarvis-cyan" />
                    </div>
                  </article>
                );
              })}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <button type="button" className="btn-secondary !px-3 !py-1.5 text-xs" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</button>
                  <span className="text-xs text-jarvis-text-dim">Page {page} of {totalPages}</span>
                  <button type="button" className="btn-secondary !px-3 !py-1.5 text-xs" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</button>
                </div>
              )}
            </div>
          )}
      </div>
    </div>
  );
}
