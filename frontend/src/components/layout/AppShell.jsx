import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  MessageSquare,
  History,
  User,
  Sun,
  Moon,
  GraduationCap,
} from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import Navbar from "./Navbar";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/chat", label: "Chat", icon: MessageSquare },
  { to: "/history", label: "History", icon: History },
  { to: "/profile", label: "Profile", icon: User },
];

/**
 * Authenticated layout: sidebar + navbar + content outlet.
 */
export default function AppShell() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="flex min-h-screen bg-surface-light dark:bg-surface-dark">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 md:flex md:flex-col">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-5 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
            <GraduationCap size={20} />
          </div>
          <div>
            <p className="font-display text-lg font-semibold tracking-tight">
              Jarvish AI
            </p>
            <p className="text-xs text-slate-500">Educational Assistant</p>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1 p-3">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                [
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  isActive
                    ? "bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900",
                ].join(" ")
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <button
            type="button"
            onClick={toggleTheme}
            className="btn-secondary w-full"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar />
        <main className="flex-1 animate-fade-in p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
