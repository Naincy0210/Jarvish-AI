import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  attendanceCheckIn,
  attendanceCheckOut,
  deleteKnowledgeDocument,
  fetchAttendance,
  fetchAttendanceSummary,
  fetchChatHistory,
  listKnowledgeDocuments,
  searchKnowledge,
  uploadKnowledgePdf,
} from "../services/api";
import { useAuth } from "../context/AuthContext";
import LoadingSpinner from "../components/common/LoadingSpinner";

function getErrorMessage(error) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => d.msg || JSON.stringify(d)).join(", ");
  }
  return error?.message || "Request failed.";
}

function isSameDay(iso, day = new Date()) {
  if (!iso) return false;
  const d = new Date(iso);
  return (
    d.getFullYear() === day.getFullYear() &&
    d.getMonth() === day.getMonth() &&
    d.getDate() === day.getDate()
  );
}

/**
 * Dashboard — live stats from existing APIs + knowledge base + attendance.
 */
export default function DashboardPage() {
  const { user } = useAuth();
  const fileRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [attendanceBusy, setAttendanceBusy] = useState(false);

  const [chatItems, setChatItems] = useState([]);
  const [chatTotal, setChatTotal] = useState(0);
  const [documents, setDocuments] = useState([]);
  const [docTotal, setDocTotal] = useState(0);
  const [attendanceSummary, setAttendanceSummary] = useState(null);
  const [attendanceItems, setAttendanceItems] = useState([]);

  const [query, setQuery] = useState("");
  const [hits, setHits] = useState([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [history, knowledge, summary, attendance] = await Promise.all([
        fetchChatHistory({ page: 1, pageSize: 100 }),
        listKnowledgeDocuments(),
        fetchAttendanceSummary(),
        fetchAttendance({ page: 1, pageSize: 7 }),
      ]);
      setChatItems(history.items || []);
      setChatTotal(history.total || 0);
      setDocuments(knowledge.documents || []);
      setDocTotal(knowledge.total || 0);
      setAttendanceSummary(summary);
      setAttendanceItems(attendance.items || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = useMemo(() => {
    const sessions = new Set(chatItems.map((m) => m.session_id));
    const todayMessages = chatItems.filter((m) => isSameDay(m.created_at)).length;
    const assistantMessages = chatItems.filter((m) => m.role === "assistant").length;
    const presentDays = attendanceSummary?.present_days ?? 0;
    const todayHint = attendanceSummary?.checked_in_today
      ? `Today: ${attendanceSummary.today_status || "present"}${
          attendanceSummary.today_check_out ? " · checked out" : " · in"
        }`
      : "Not checked in today";

    return [
      {
        title: "Attendance",
        value: String(presentDays),
        hint: todayHint,
      },
      {
        title: "Emotion Analytics",
        value: "—",
        hint: "Detect emotions from Chat camera",
      },
      {
        title: "Chat Statistics",
        value: String(chatTotal),
        hint: `${sessions.size} session${sessions.size === 1 ? "" : "s"} · ${assistantMessages} replies`,
      },
      {
        title: "Learning Progress",
        value: String(docTotal),
        hint: "PDFs in your knowledge base",
      },
      {
        title: "Daily Usage",
        value: String(todayMessages),
        hint: "Messages sent/received today",
      },
    ];
  }, [chatItems, chatTotal, docTotal, attendanceSummary]);

  async function handleCheckIn() {
    setAttendanceBusy(true);
    try {
      await attendanceCheckIn({ source: "manual" });
      toast.success("Checked in for today");
      await loadDashboard();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAttendanceBusy(false);
    }
  }

  async function handleCheckOut() {
    setAttendanceBusy(true);
    try {
      await attendanceCheckOut();
      toast.success("Checked out for today");
      await loadDashboard();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAttendanceBusy(false);
    }
  }

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Only PDF files are supported.");
      event.target.value = "";
      return;
    }

    setUploading(true);
    try {
      const result = await uploadKnowledgePdf(file);
      toast.success(
        `Uploaded ${result.filename} (${result.chunks} chunks)`
      );
      await loadDashboard();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function handleDelete(documentId) {
    if (!window.confirm("Delete this document and its vectors?")) return;
    setDeletingId(documentId);
    try {
      await deleteKnowledgeDocument(documentId);
      toast.success("Document deleted");
      await loadDashboard();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSearch(event) {
    event.preventDefault();
    const q = query.trim();
    if (!q) return;
    setSearching(true);
    try {
      const result = await searchKnowledge(q, 4);
      setHits(result.hits || []);
      if (!(result.hits || []).length) {
        toast("No matching chunks found");
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Dashboard</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Overview of attendance, emotions, chat activity, and learning progress.
            {user?.full_name ? ` Welcome, ${user.full_name}.` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!attendanceSummary?.checked_in_today ? (
            <button
              type="button"
              className="btn-secondary !py-2 text-xs"
              onClick={handleCheckIn}
              disabled={attendanceBusy || loading}
            >
              {attendanceBusy ? "Working…" : "Check in"}
            </button>
          ) : !attendanceSummary?.today_check_out ? (
            <button
              type="button"
              className="btn-secondary !py-2 text-xs"
              onClick={handleCheckOut}
              disabled={attendanceBusy || loading}
            >
              {attendanceBusy ? "Working…" : "Check out"}
            </button>
          ) : null}
          <Link to="/chat" className="btn-primary !py-2 text-xs">
            Open chat
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="card">
          <LoadingSpinner label="Loading dashboard…" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {stats.map((card) => (
            <article key={card.title} className="card">
              <p className="text-sm font-medium text-slate-500">{card.title}</p>
              <p className="mt-2 font-display text-3xl font-bold text-brand-600">
                {card.value}
              </p>
              <p className="mt-2 text-xs text-slate-400">{card.hint}</p>
            </article>
          ))}
        </div>
      )}

      <section className="card space-y-3">
        <h3 className="font-display text-lg font-semibold">Recent attendance</h3>
        {attendanceItems.length === 0 ? (
          <p className="text-sm text-slate-400">No attendance records yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
            {attendanceItems.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <span className="font-medium capitalize text-slate-700 dark:text-slate-200">
                  {row.attendance_date} · {row.status}
                </span>
                <span className="text-xs text-slate-400">
                  {row.source.replaceAll("_", " ")}
                  {row.check_out_time ? " · checked out" : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold">Knowledge base</h3>
            <p className="mt-1 text-xs text-slate-500">
              Upload PDFs for RAG grounding in chat (Planner → Knowledge → LLM).
            </p>
          </div>
          <label className="btn-primary !py-2 text-xs cursor-pointer">
            {uploading ? "Uploading…" : "Upload PDF"}
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              disabled={uploading}
              onChange={handleUpload}
            />
          </label>
        </div>

        {documents.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-400 dark:bg-slate-950">
            No documents yet. Upload a PDF to ground Jarvish answers in your materials.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {documents.map((doc) => (
              <li
                key={doc.document_id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                    {doc.filename || doc.document_id}
                  </p>
                  <p className="truncate text-xs text-slate-400">{doc.document_id}</p>
                </div>
                <button
                  type="button"
                  className="btn-secondary !px-3 !py-1.5 text-xs"
                  disabled={deletingId === doc.document_id}
                  onClick={() => handleDelete(doc.document_id)}
                >
                  {deletingId === doc.document_id ? "Deleting…" : "Delete"}
                </button>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleSearch} className="flex flex-col gap-2 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row">
          <input
            className="input-field"
            placeholder="Search your knowledge base…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={searching}
          />
          <button
            type="submit"
            className="btn-secondary shrink-0"
            disabled={searching || !query.trim()}
          >
            {searching ? "Searching…" : "Search"}
          </button>
        </form>

        {hits.length > 0 && (
          <div className="space-y-2">
            {hits.map((hit, index) => (
              <article
                key={`${hit.document_id}-${hit.chunk_index}-${index}`}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <p className="mb-1 font-medium text-slate-600 dark:text-slate-300">
                  {hit.filename || "document"} · score {hit.score ?? "—"}
                </p>
                <p className="whitespace-pre-wrap text-slate-500 dark:text-slate-400">
                  {hit.content}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
