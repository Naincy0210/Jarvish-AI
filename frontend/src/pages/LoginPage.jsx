import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Cpu } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

function getErr(e) {
  const d = e?.response?.data?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x) => x.msg || JSON.stringify(x)).join(", ");
  return e?.message || "Sign in failed.";
}

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-jarvis-bg px-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(0,229,255,0.08),transparent_50%)]" />
      <div className="relative w-full max-w-md animate-fade-in">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-jarvis-cyan/10 text-jarvis-cyan shadow-glow-sm"><Cpu size={24} /></div>
          <h1 className="font-display text-2xl font-bold text-white">{title}</h1>
          <p className="mt-1 text-sm text-jarvis-text-dim">{subtitle}</p>
        </div>
        <div className="card p-6">{children}</div>
        <p className="mt-4 text-center hud-text">Just A Rather Very Intelligent System</p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/chat";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault(); setError(null); setSubmitting(true);
    try { await login(email.trim(), password); toast.success("J.A.R.V.I.S online"); navigate(from, { replace: true }); }
    catch (err) { const m = getErr(err); setError(m); toast.error(m); }
    finally { setSubmitting(false); }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to activate J.A.R.V.I.S">
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-jarvis-text" htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" required className="input-field" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} disabled={submitting} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-jarvis-text" htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" required className="input-field" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} disabled={submitting} />
        </div>
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-jarvis-text-dim"><input type="checkbox" className="rounded border-jarvis-border bg-jarvis-panel" />Remember me</label>
          <Link to="/forgot-password" className="font-medium text-jarvis-cyan hover:text-jarvis-cyan/80">Forgot password?</Link>
        </div>
        {error && <p className="text-xs text-jarvis-red" role="alert">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={submitting}>{submitting ? "Authenticating…" : "Sign in"}</button>
      </form>
      <p className="mt-6 text-center text-sm text-jarvis-text-dim">New here? <Link to="/register" className="font-semibold text-jarvis-cyan">Create an account</Link></p>
    </AuthLayout>
  );
}
