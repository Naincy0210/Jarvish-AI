import { Link, useNavigate } from "react-router-dom";
import { Menu } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

/**
 * Top navigation bar for authenticated screens.
 */
export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await logout();
      toast.success("Signed out");
      navigate("/login", { replace: true });
    } catch {
      toast.error("Could not sign out cleanly");
      navigate("/login", { replace: true });
    }
  }

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90 md:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900 md:hidden"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <h1 className="font-display text-base font-semibold md:text-lg">
          Workspace
        </h1>
      </div>

      <div className="flex items-center gap-3">
        {isAuthenticated && user ? (
          <>
            <span className="hidden max-w-[12rem] truncate text-xs text-slate-500 sm:inline">
              {user.full_name || user.email}
            </span>
            <Link to="/profile" className="btn-secondary !px-3 !py-1.5 text-xs">
              Profile
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-secondary !px-3 !py-1.5 text-xs"
            >
              Sign out
            </button>
          </>
        ) : (
          <Link to="/login" className="btn-secondary !px-3 !py-1.5 text-xs">
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}
