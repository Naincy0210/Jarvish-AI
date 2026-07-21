import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { AuthLayout } from "./LoginPage";
import { registerUser } from "../services/auth";

export default function RegisterPage() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      alert("Passwords do not match");
      return;
    }

    try {
      await registerUser({
        full_name: fullName,
        email,
        password,
      });

      alert("Registration Successful!");

      navigate("/login");
    } catch (err) {
      alert(
        err.response?.data?.detail ||
          "Registration Failed"
      );
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join Jarvish AI and start learning smarter."
    >
      <form
        className="space-y-4"
        onSubmit={handleRegister}
      >
        <div>
          <label className="mb-1.5 block text-sm font-medium">
            Full Name
          </label>

          <input
            className="input-field"
            value={fullName}
            onChange={(e) =>
              setFullName(e.target.value)
            }
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">
            Email
          </label>

          <input
            type="email"
            className="input-field"
            value={email}
            onChange={(e) =>
              setEmail(e.target.value)
            }
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">
            Password
          </label>

          <input
            type="password"
            className="input-field"
            value={password}
            onChange={(e) =>
              setPassword(e.target.value)
            }
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">
            Confirm Password
          </label>

          <input
            type="password"
            className="input-field"
            value={confirmPassword}
            onChange={(e) =>
              setConfirmPassword(e.target.value)
            }
            required
          />
        </div>

        <button
          className="btn-primary w-full"
          type="submit"
        >
          Create Account
        </button>
      </form>

      <p className="mt-6 text-center text-sm">
        Already have an account?

        <Link
          to="/login"
          className="font-semibold text-brand-600 ml-2"
        >
          Sign In
        </Link>
      </p>
    </AuthLayout>
  );
}