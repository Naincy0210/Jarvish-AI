import { Link, useNavigate } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { useState } from "react";

import { loginUser } from "../services/auth";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const navigate = useNavigate();

  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const response = await loginUser(email, password);

      login(response.access_token);

      alert("Login Successful!");

      navigate("/dashboard");
    } catch (err) {
      alert(err.response?.data?.detail || "Login Failed");
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue learning with Jarvish AI."
    >
      <form className="space-y-4" onSubmit={handleLogin}>
        <div>
          <label className="mb-1.5 block text-sm font-medium">
            Email
          </label>

          <input
            type="email"
            required
            className="input-field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@school.edu"
          />
        </div>


        <div>
          <label className="mb-1.5 block text-sm font-medium">
            Password
          </label>

          <input
            type="password"
            required
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="********"
          />
        </div>


        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-slate-600">
            <input type="checkbox" />
            Remember me
          </label>

          <Link
            to="/forgot-password"
            className="font-medium text-brand-600"
          >
            Forgot password?
          </Link>
        </div>


        <button
          type="submit"
          className="btn-primary w-full"
        >
          Sign In
        </button>

      </form>


      <p className="mt-6 text-center text-sm">
        New here?

        <Link
          to="/register"
          className="font-semibold text-brand-600 ml-2"
        >
          Create an account
        </Link>
      </p>

    </AuthLayout>
  );
}


export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-brand-50 to-sky-100 px-4">

      <div className="w-full max-w-md">

        <div className="mb-6 flex flex-col items-center text-center">

          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white">
            <GraduationCap size={24} />
          </div>


          <h1 className="text-2xl font-bold">
            {title}
          </h1>


          <p className="mt-1 text-sm text-slate-500">
            {subtitle}
          </p>

        </div>


        <div className="card">
          {children}
        </div>


      </div>

    </div>
  );
}