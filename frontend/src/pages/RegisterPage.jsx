import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { AuthLayout } from "./LoginPage";
import { useAuth } from "../context/AuthContext";

function getErr(e) {
  const d = e?.response?.data?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x) => x.msg || JSON.stringify(x)).join(", ");
  return e?.message || "Registration failed.";
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault(); setError(null);
    if (password !== confirmPassword) { const m = "Passwords do not match."; setError(m); toast.error(m); return; }
    setSubmitting(true);
    try { await register({ email: email.trim(), password, full_name: fullName.trim() }); toast.success("Account created! J.A.R.V.I.S online"); navigate("/chat", { replace: true }); }
    catch (err) { const m = getErr(err); setError(m); toast.error(m); }
    finally { setSubmitting(false); }
  }

  return (
    <AuthLayout title="Create your account" subtitle="Activate your personal J.A.R.V.I.S assistant">
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div><label className="mb-1.5 block text-sm font-medium text-jarvis-text" htmlFor="fullName">Full name</label>
          <input id="fullName" type="text" required className="input-field" placeholder="Alex Morgan" value={fullName} onChange={(e) => setFullName(e.target.value)} disabled={submitting} /></div>
        <div><label className="mb-1.5 block text-sm font-medium text-jarvis-text" htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" required className="input-field" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} disabled={submitting} /></div>
        <div><label className="mb-1.5 block text-sm font-medium text-jarvis-text" htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="new-password" required minLength={8} className="input-field" placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} disabled={submitting} />
          <p className="mt-1 text-[11px] text-jarvis-muted">Must include at least one letter and one digit.</p></div>
        <div><label className="mb-1.5 block text-sm font-medium text-jarvis-text" htmlFor="confirmPassword">Confirm password</label>
          <input id="confirmPassword" type="password" autoComplete="new-password" required minLength={8} className="input-field" placeholder="Repeat password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} disabled={submitting} /></div>
        {error && <p className="text-xs text-jarvis-red" role="alert">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={submitting}>{submitting ? "Creating account…" : "Create account"}</button>
      </form>
      <p className="mt-6 text-center text-sm text-jarvis-text-dim">Already have an account? <Link to="/login" className="font-semibold text-jarvis-cyan">Sign in</Link></p>
    </AuthLayout>
  );
}
