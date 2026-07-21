import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { GraduationCap, Sparkles, BookOpen, Mic } from "lucide-react";
import { fetchHealth } from "../services/api";
import { useTheme } from "../context/ThemeContext";

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const [apiStatus, setApiStatus] = useState("checking");

  useEffect(() => {
    fetchHealth()
      .then((data) => setApiStatus(data.status || "online"))
      .catch(() => setApiStatus("offline"));
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-50 via-brand-50 to-sky-100 dark:from-slate-950 dark:via-slate-900 dark:to-brand-950">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(51,147,255,0.18),transparent_45%),radial-gradient(circle_at_80%_0%,rgba(14,165,233,0.15),transparent_40%)]" />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-soft">
            <GraduationCap size={22} />
          </div>
          <span className="font-display text-xl font-bold tracking-tight">
            Jarvish AI
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={toggleTheme} className="btn-secondary !px-3">
            {theme === "dark" ? "Light" : "Dark"}
          </button>
          <Link to="/login" className="btn-secondary">
            Sign in
          </Link>
          <Link to="/register" className="btn-primary">
            Get started
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-6xl gap-12 px-6 pb-20 pt-10 md:grid-cols-2 md:items-center md:pt-16">
        <section className="animate-fade-in">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-xs font-medium text-brand-700 shadow-sm dark:bg-slate-900/70 dark:text-brand-300">
            <Sparkles size={14} />
            Intelligent educational companion
          </p>
          <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-slate-900 dark:text-white md:text-5xl">
            Learn smarter with{" "}
            <span className="text-brand-600 dark:text-brand-400">Jarvish AI</span>
          </h1>
          <p className="mt-4 max-w-lg text-base text-slate-600 dark:text-slate-300 md:text-lg">
            Chat with an AI tutor, explore your knowledge base, track emotions and
            attendance, and learn hands-free with voice — all in one workspace.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="btn-primary">
              Create account
            </Link>
            <Link to="/dashboard" className="btn-secondary">
              Open dashboard
            </Link>
          </div>
          <p className="mt-6 text-xs text-slate-500">
            API status:{" "}
            <span
              className={
                apiStatus === "healthy" || apiStatus === "online"
                  ? "font-semibold text-emerald-600"
                  : apiStatus === "checking"
                    ? "font-semibold text-amber-600"
                    : "font-semibold text-rose-600"
              }
            >
              {apiStatus}
            </span>
          </p>
        </section>

        <section className="grid gap-4 animate-fade-in sm:grid-cols-2">
          {[
            {
              icon: BookOpen,
              title: "RAG Knowledge",
              body: "Upload PDFs and ask questions grounded in your materials.",
            },
            {
              icon: Mic,
              title: "Voice Assistant",
              body: "Speak naturally — Whisper STT and TTS keep learning fluid.",
            },
            {
              icon: Sparkles,
              title: "Emotion Aware",
              body: "Webcam emotion signals help adapt pace and engagement.",
            },
            {
              icon: GraduationCap,
              title: "Learning Dashboard",
              body: "Attendance, chat stats, and progress in one clear view.",
            },
          ].map(({ icon: Icon, title, body }) => (
            <article key={title} className="card">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                <Icon size={18} />
              </div>
              <h2 className="font-display text-base font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{body}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
