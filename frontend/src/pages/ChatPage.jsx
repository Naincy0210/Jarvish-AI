import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { fetchChatHistory, sendChatMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import LoadingSpinner from "../components/common/LoadingSpinner";

const SESSION_STORAGE_KEY = "jarvish-chat-session";

function getErrorMessage(error) {
  if (error?.response?.status === 401) {
    return "Please sign in to use chat.";
  }
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  return error?.message || "Something went wrong. Please try again.";
}

export default function ChatPage() {
  const { isAuthenticated } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sessionId, setSessionId] = useState(
    () => sessionStorage.getItem(SESSION_STORAGE_KEY) || null
  );
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, sending, scrollToBottom]);

  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      if (!isAuthenticated) {
        setLoadingHistory(false);
        setMessages([]);
        return;
      }

      setLoadingHistory(true);
      setError(null);

      try {
        const storedSession = sessionStorage.getItem(SESSION_STORAGE_KEY);
        const data = await fetchChatHistory({
          page: 1,
          pageSize: 100,
          sessionId: storedSession || null,
        });

        if (cancelled) return;

        const items = [...(data.items || [])].reverse();
        setMessages(
          items.map((item) => ({
            id: item.id,
            role: item.role,
            content: item.message,
            createdAt: item.created_at,
            modelUsed: item.model_used,
          }))
        );

        if (storedSession) {
          setSessionId(storedSession);
        } else if (items.length > 0) {
          const latestSession = items[items.length - 1].session_id;
          setSessionId(latestSession);
          sessionStorage.setItem(SESSION_STORAGE_KEY, latestSession);
        }
      } catch (err) {
        if (cancelled) return;
        const message = getErrorMessage(err);
        setError(message);
        if (err?.response?.status !== 401) {
          toast.error(message);
        }
      } finally {
        if (!cancelled) setLoadingHistory(false);
      }
    }

    loadHistory();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  async function handleSubmit(event) {
    event.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    if (!isAuthenticated) {
      setError("Please sign in to use chat.");
      toast.error("Please sign in to use chat.");
      return;
    }

    setSending(true);
    setError(null);
    setInput("");

    const tempId = `temp-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: tempId, role: "user", content: text, pending: true },
    ]);

    try {
      const data = await sendChatMessage(text, sessionId);
      const nextSession = data.session_id;
      setSessionId(nextSession);
      sessionStorage.setItem(SESSION_STORAGE_KEY, nextSession);

      setMessages((prev) => {
        const withoutTemp = prev.filter((m) => m.id !== tempId);
        return [
          ...withoutTemp,
          {
            id: data.user_message_id,
            role: "user",
            content: text,
          },
          {
            id: data.assistant_message_id,
            role: "assistant",
            content: data.reply,
            modelUsed: data.model_used,
            contextSources: data.context_sources,
          },
        ];
      });
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setInput(text);
      const message = getErrorMessage(err);
      setError(message);
      toast.error(message);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSubmit(event);
    }
  }

  function handleNewChat() {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setSessionId(null);
    setMessages([]);
    setError(null);
    inputRef.current?.focus();
  }

  return (
    <div className="flex h-[calc(100vh-7.5rem)] flex-col">
      <section className="card flex min-h-0 flex-1 flex-col">
        <header className="mb-3 flex items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-semibold">AI Chat</h2>
            <p className="text-xs text-slate-500">
              Chat with Jarvish AI - your educational assistant
            </p>
          </div>
          <button
            type="button"
            onClick={handleNewChat}
            className="btn-secondary !px-3 !py-1.5 text-xs"
            disabled={sending}
          >
            New chat
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-slate-50 dark:bg-slate-950">
          {!isAuthenticated ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center text-sm text-slate-500">
              <p>Sign in to chat with Jarvish AI.</p>
              <Link to="/login" className="btn-primary !py-2 text-xs">
                Go to sign in
              </Link>
            </div>
          ) : loadingHistory ? (
            <LoadingSpinner label="Loading conversation…" />
          ) : (
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.length === 0 && !sending && (
                <p className="py-8 text-center text-sm text-slate-400">
                  Ask a question to start learning with Jarvish.
                </p>
              )}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={[
                    "flex",
                    msg.role === "user" ? "justify-end" : "justify-start",
                  ].join(" ")}
                >
                  <div
                    className={[
                      "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm",
                      msg.role === "user"
                        ? "bg-brand-600 text-white"
                        : "border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100",
                      msg.pending ? "opacity-70" : "",
                    ].join(" ")}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    {msg.role === "assistant" && msg.modelUsed && (
                      <p className="mt-1.5 text-[10px] uppercase tracking-wide text-slate-400">
                        {msg.modelUsed}
                      </p>
                    )}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-400 dark:border-slate-700 dark:bg-slate-900">
                    Jarvish is thinking…
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {error && isAuthenticated && (
          <p className="mt-2 text-xs text-rose-600 dark:text-rose-400" role="alert">
            {error}
          </p>
        )}

        <form className="mt-3 flex gap-2" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            className="input-field"
            placeholder="Ask Jarvish anything… (Press Enter to send)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!isAuthenticated || sending || loadingHistory}
            maxLength={8000}
            autoComplete="off"
          />
          <button
            type="submit"
            className="btn-primary shrink-0"
            disabled={
              !isAuthenticated ||
              sending ||
              loadingHistory ||
              !input.trim()
            }
          >
            {sending ? "Sending…" : "Send"}
          </button>
        </form>
      </section>
    </div>
  );
}
