import { Link } from "react-router-dom";
import { Menu } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

/**
 * Top navigation bar for authenticated screens.
 */
export default function Navbar() {
  const { isAuthenticated, logout } = useAuth();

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
        <span className="hidden text-xs text-slate-500 sm:inline">
          Module 1 — Foundation ready
        </span>

        {isAuthenticated ? (
          <>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Welcome, User
            </span>

            <button
              onClick={logout}
              className="btn-secondary !px-3 !py-1.5 text-xs"
            >
              Logout
            </button>
          </>
        ) : (
          <Link
            to="/login"
            className="btn-secondary !px-3 !py-1.5 text-xs"
          >
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}