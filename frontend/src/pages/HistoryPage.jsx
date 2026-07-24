import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { fetchChatHistory } from "../services/api";
import LoadingSpinner from "../components/common/LoadingSpinner";

const SESSION_STORAGE_KEY = "jarvish-chat-session";

function getErrorMessage(error) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  return error?.message || "Could not load chat history.";
}

function formatDate(value) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return String(value);
  }
}

/**
 * Chat history — loads from GET /chat-history, grouped by session.
 */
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
      setLoading(true);
      setError(null);
      try {
        const data = await fetchChatHistory({ page, pageSize });
        if (cancelled) return;
        setItems(data.items || []);
        setTotal(data.total || 0);
      } catch (err) {
        if (cancelled) return;
        const message = getErrorMessage(err);
        setError(message);
        toast.error(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [page]);

  const sessions = useMemo(() => {
    const map = new Map();
    // API returns newest-first; keep that order when grouping
    for (const item of items) {
      const sid = item.session_id;
      if (!map.has(sid)) {
        map.set(sid, {
          sessionId: sid,
          messages: [],
          latestAt: item.created_at,
        });
      }
      map.get(sid).messages.push(item);
    }
    return Array.from(map.values());
  }, [items]);

  function openSession(sessionId) {
    sessionStorage.setItem(SESSION_STORAGE_KEY, sessionId);
    navigate("/chat");
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Chat History</h2>
          <p className="mt-1 text-sm text-slate-500">
            Past conversations stored in PostgreSQL.
          </p>
        </div>
        {total > 0 && (
          <p className="text-xs text-slate-400">
            {total} message{total === 1 ? "" : "s"}
          </p>
        )}
      </div>

      {loading ? (
        <div className="card">
          <LoadingSpinner label="Loading history…" />
        </div>
      ) : error ? (
        <div className="card text-sm text-rose-600 dark:text-rose-400" role="alert">
          {error}
        </div>
      ) : sessions.length === 0 ? (
        <div className="card flex h-64 flex-col items-center justify-center gap-3 text-sm text-slate-400">
          <p>No conversations yet.</p>
          <button
            type="button"
            className="btn-primary !py-2 text-xs"
            onClick={() => navigate("/chat")}
          >
            Start chatting
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => {
            const preview =
              session.messages.find((m) => m.role === "user")?.message ||
              session.messages[0]?.message ||
              "Conversation";
            const count = session.messages.length;

            return (
              <article key={session.sessionId} className="card">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {preview}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {formatDate(session.latestAt)} · {count} message
                      {count === 1 ? "" : "s"}
                    </p>
                    <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                      {session.messages.slice(0, 4).map((msg) => (
                        <li
                          key={msg.id}
                          className="truncate text-xs text-slate-500 dark:text-slate-400"
                        >
                          <span className="font-medium capitalize text-slate-600 dark:text-slate-300">
                            {msg.role}:
                          </span>{" "}
                          {msg.message}
                        </li>
                      ))}
                      {session.messages.length > 4 && (
                        <li className="text-xs text-slate-400">
                          +{session.messages.length - 4} more…
                        </li>
                      )}
                    </ul>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary !px-3 !py-1.5 text-xs"
                    onClick={() => openSession(session.sessionId)}
                  >
                    Continue
                  </button>
                </div>
              </article>
            );
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                className="btn-secondary !px-3 !py-1.5 text-xs"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span className="text-xs text-slate-400">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="btn-secondary !px-3 !py-1.5 text-xs"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
