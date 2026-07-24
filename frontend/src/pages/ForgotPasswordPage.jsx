import { Link } from "react-router-dom";
import { AuthLayout } from "./LoginPage";

/**
 * Forgot password shell — email reset flow wired in Module 6.
 */
export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      title="Reset password"
      subtitle="Enter your email and we'll send a reset link."
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
        }}
      >
        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            className="input-field"
            placeholder="you@school.edu"
          />
        </div>
        <button type="submit" className="btn-primary w-full">
          Send reset link
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Remembered it?{" "}
        <Link to="/login" className="font-semibold text-brand-600">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
