import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Cpu, Sparkles, FileText, Mic } from "lucide-react";
import { fetchHealth } from "../services/api";

export default function LandingPage() {
  const [apiStatus, setApiStatus] = useState("checking");
  useEffect(() => { fetchHealth().then((d) => setApiStatus(d.status || "online")).catch(() => setApiStatus("offline")); }, []);

  return (
    <div className="relative min-h-screen overflow-hidden bg-jarvis-bg">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(0,229,255,0.12),transparent_50%),radial-gradient(circle_at_80%_0%,rgba(27,143,255,0.10),transparent_40%)]" />
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-jarvis-cyan/10 text-jarvis-cyan shadow-glow-sm"><Cpu size={22} /></div>
          <div><span className="font-display text-xl font-bold tracking-tight text-white">J.A.R.V.I.S</span><p className="hud-text">Jarvish AI</p></div>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/login" className="btn-secondary">Sign in</Link>
          <Link to="/register" className="btn-primary">Get started</Link>
        </div>
      </header>
      <main className="relative z-10 mx-auto grid max-w-6xl gap-12 px-6 pb-20 pt-10 md:grid-cols-2 md:items-center md:pt-16">
        <section className="animate-fade-in">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-jarvis-cyan/20 bg-jarvis-cyan/5 px-3 py-1 text-xs font-medium text-jarvis-cyan">
            <Sparkles size={14} /> Just A Rather Very Intelligent System
          </p>
          <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-white md:text-5xl">
            Your personal <span className="text-jarvis-cyan">AI assistant</span>
          </h1>
          <p className="mt-4 max-w-lg text-base text-jarvis-text-dim md:text-lg">
            Chat, search, analyze documents, and interact by voice with J.A.R.V.I.S — your intelligent command console for everyday tasks.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="btn-primary">Activate J.A.R.V.I.S</Link>
            <Link to="/login" className="btn-secondary">Sign in</Link>
          </div>
          <p className="mt-6 text-xs text-jarvis-muted">System status: <span className={apiStatus === "healthy" || apiStatus === "online" ? "font-semibold text-jarvis-green" : apiStatus === "checking" ? "font-semibold text-jarvis-amber" : "font-semibold text-jarvis-red"}>{apiStatus}</span></p>
        </section>
        <section className="grid gap-4 animate-fade-in sm:grid-cols-2">
          {[
            { icon: FileText, title: "Document Intelligence", body: "Upload PDFs and ask questions grounded in your own documents." },
            { icon: Mic, title: "Voice Assistant", body: "Speak naturally — J.A.R.V.I.S transcribes and responds aloud." },
            { icon: Sparkles, title: "Smart Responses", body: "Markdown, code blocks, and context-aware answers in real time." },
            { icon: Cpu, title: "Activity Monitor", body: "Watch J.A.R.V.I.S think, search, and generate in real time." },
          ].map(({ icon: Icon, title, body }) => (
            <article key={title} className="card p-5">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-jarvis-cyan/10 text-jarvis-cyan"><Icon size={18} /></div>
              <h2 className="font-display text-base font-semibold text-white">{title}</h2>
              <p className="mt-1 text-sm text-jarvis-text-dim">{body}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
