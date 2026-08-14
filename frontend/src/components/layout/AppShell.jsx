import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Plus, MessageSquare, Factory as History, Settings, User, Search, Cpu } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useState } from "react";
import { fetchChatHistory } from "../../services/api";

const SESSION_KEY = "jarvish-chat-session";

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [recentSessions, setRecentSessions] = useState([]);

  async function handleSearch(e) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    try {
      const data = await fetchChatHistory({ page: 1, pageSize: 50 });
      const filtered = (data.items || []).filter((item) => item.message.toLowerCase().includes(q.toLowerCase()));
      const map = new Map();
      for (const item of filtered) {
        if (!map.has(item.session_id)) map.set(item.session_id, { sessionId: item.session_id, preview: item.message.slice(0, 60), createdAt: item.created_at });
      }
      setRecentSessions(Array.from(map.values()).slice(0, 8));
    } catch {} finally { setSearching(false); }
  }

  function openSession(sid) { sessionStorage.setItem(SESSION_KEY, sid); navigate("/chat"); setSidebarOpen(false); }
  function newChat() { sessionStorage.removeItem(SESSION_KEY); navigate("/chat"); setSidebarOpen(false); }
  async function handleLogout() { await logout(); navigate("/login", { replace: true }); }

  const navLink = (to, icon, label) => (
    <NavLink to={to} onClick={() => setSidebarOpen(false)}
      className={({ isActive }) => [
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
        isActive ? "bg-jarvis-cyan/10 text-jarvis-cyan" : "text-jarvis-text-dim hover:bg-jarvis-panel/40 hover:text-jarvis-text",
      ].join(" ")}>
      {icon} {label}
    </NavLink>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-jarvis-bg">
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-jarvis-bg/60 backdrop-blur-sm md:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside className={`fixed z-40 flex w-64 shrink-0 flex-col border-r border-jarvis-border bg-jarvis-surface/95 backdrop-blur-xl transition-transform md:relative md:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center gap-2.5 border-b border-jarvis-border px-4 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-jarvis-cyan/10 text-jarvis-cyan shadow-glow-sm"><Cpu size={18} /></div>
          <div><p className="font-display text-base font-bold tracking-tight text-white">J.A.R.V.I.S</p><p className="hud-text">Jarvish AI</p></div>
        </div>

        <div className="p-3">
          <button type="button" onClick={newChat}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-jarvis-cyan/30 bg-jarvis-cyan/5 px-3 py-2.5 text-sm font-medium text-jarvis-cyan transition hover:bg-jarvis-cyan/10 hover:shadow-glow-sm">
            <Plus size={16} /> New Chat
          </button>
        </div>

        <div className="px-3 pb-2">
          <form onSubmit={handleSearch} className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-jarvis-muted" />
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search conversations…"
              className="w-full rounded-lg border border-jarvis-border bg-jarvis-panel/40 py-2 pl-8 pr-2 text-xs text-jarvis-text outline-none placeholder:text-jarvis-muted focus:border-jarvis-cyan/30" />
          </form>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-2">
          <p className="mb-2 hud-text px-1">{searchQuery ? "Search Results" : "Recent"}</p>
          {searching ? <p className="px-1 text-xs text-jarvis-muted">Searching…</p>
            : recentSessions.length > 0 ? (
              <div className="space-y-1">
                {recentSessions.map((s) => (
                  <button key={s.sessionId} type="button" onClick={() => openSession(s.sessionId)}
                    className="flex w-full items-start gap-2 rounded-lg px-2 py-2 text-left text-xs text-jarvis-text-dim transition hover:bg-jarvis-panel/40 hover:text-jarvis-text">
                    <MessageSquare size={12} className="mt-0.5 shrink-0 text-jarvis-muted" />
                    <span className="truncate">{s.preview}</span>
                  </button>
                ))}
              </div>
            ) : !searchQuery && <p className="px-1 text-xs text-jarvis-muted/60">No recent conversations</p>}
        </div>

        <nav className="border-t border-jarvis-border p-3">
          <div className="space-y-1">
            {navLink("/chat", <MessageSquare size={16} />, "Chat")}
            {navLink("/history", <History size={16} />, "History")}
            {navLink("/settings", <Settings size={16} />, "Settings")}
            {navLink("/profile", <User size={16} />, "Profile")}
          </div>
        </nav>

        <div className="border-t border-jarvis-border p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-jarvis-panel text-xs font-semibold text-jarvis-cyan">
              {(user?.full_name || user?.email || "U").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-jarvis-text">{user?.full_name || "User"}</p>
              <button type="button" onClick={handleLogout} className="text-[10px] text-jarvis-muted hover:text-jarvis-red">Sign out</button>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-12 items-center justify-between border-b border-jarvis-border bg-jarvis-surface/80 px-4 backdrop-blur-md md:hidden">
          <button type="button" onClick={() => setSidebarOpen(true)} className="text-jarvis-text-dim hover:text-jarvis-cyan"><Search size={18} /></button>
          <span className="font-display text-sm font-bold tracking-tight text-white">J.A.R.V.I.S</span>
          <button type="button" onClick={newChat} className="text-jarvis-text-dim hover:text-jarvis-cyan"><Plus size={18} /></button>
        </div>
        <main className="flex-1 overflow-hidden"><Outlet /></main>
      </div>
    </div>
  );
}
