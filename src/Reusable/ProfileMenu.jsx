import { createElement, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { User, Building2, Users, ShieldCheck, LogOut, ChevronDown, Moon, MessageSquarePlus } from "lucide-react";
import { logout } from "../authSession";
import { initialsFor as initialsForName } from "../nameHelpers";

const initialsFor = (user) => initialsForName(user?.full_name || user?.email);


const LINKS = [
  { to: "/settings#profile", label: "My profile", icon: User },
  { to: "/settings#company", label: "Company", icon: Building2 },
  { to: "/settings#team", label: "Team members", icon: Users },
  { to: "/security", label: "Password & security", icon: ShieldCheck },
];

// The account button in the Topbar: a round avatar with the person's
// initials (in place of the name + role text, which crowded the bar on
// phones). Opens a menu with who is signed in, shortcuts into Settings,
// and Log out.
// Phones also get "Dark mode" and "Report feedback" here, since the Topbar
// only keeps the bell and this button at phone width.
export default function ProfileMenu({ user, loadingAuth, theme, onToggleTheme, onOpenFeedback }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const location = useLocation();
  const name = user?.full_name || user?.email || "User";
  const role = user?.role || "Unknown Role";

  // Close on navigation, outside click or Escape.
  useEffect(() => setOpen(false), [location.pathname, location.hash]);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (loadingAuth) {
    return <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gray-100 dark:bg-gray-700 animate-pulse" />;
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${name}`}
        className="flex items-center gap-1 rounded-full pl-0.5 pr-1 sm:pr-1.5 py-0.5 border border-gold-300 dark:border-gold-500/40 bg-gold-50 dark:bg-gold-500/10 shadow-sm hover:bg-brand-500 hover:border-brand-500 active:scale-95 transition group"
      >
        <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-brand-500 text-gold-200 text-[0.6875rem] sm:text-xs font-bold flex items-center justify-center group-hover:bg-gold-400 group-hover:text-brand-800 transition-colors">
          {initialsFor(user)}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-black dark:text-gold-200 group-hover:text-gold-300 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-50 overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 flex items-center gap-3">
            <span className="w-10 h-10 flex-shrink-0 rounded-full bg-brand-500 text-gold-200 text-sm font-bold flex items-center justify-center">
              {initialsFor(user)}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-900 dark:text-gray-100 leading-tight break-words">{name}</p>
              {user?.email && user?.full_name && (
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.email}</p>
              )}
              <span className="inline-block mt-1.5 text-[0.625rem] leading-none whitespace-nowrap uppercase tracking-wider font-bold text-gold-800 dark:text-gold-200 bg-gold-100 dark:bg-gold-500/20 px-2 py-1 rounded-full">
                {role}
              </span>
            </div>
          </div>

          {user?.company_name && (
            <p className="px-4 pt-2 text-[0.6875rem] font-semibold uppercase tracking-wider text-gray-900 dark:text-gray-100 truncate">
              {user.company_name}
            </p>
          )}
          <ul className="py-1">
            {LINKS.map(({ to, label, icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  role="menuitem"
                  className="flex items-center gap-3 px-4 min-h-11 text-sm text-gray-700 dark:text-gray-200 hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-gray-700 dark:hover:text-gold-300 transition-colors"
                >
                  {createElement(icon, { className: "w-4 h-4 flex-shrink-0" })}
                  {label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="md:hidden border-t border-gray-100 dark:border-gray-700 py-1">
            {onToggleTheme && (
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={theme === "dark"}
                onClick={onToggleTheme}
                className="w-full flex items-center justify-between gap-3 px-4 min-h-11 text-sm text-gray-700 dark:text-gray-200 hover:bg-brand-50 dark:hover:bg-gray-700 transition-colors"
              >
                <span className="flex items-center gap-3">
                  <Moon className="w-4 h-4 flex-shrink-0" /> Dark mode
                </span>
                <span className={`relative w-9 h-5 rounded-full transition-colors ${theme === "dark" ? "bg-brand-500" : "bg-gray-300"}`}>
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${theme === "dark" ? "translate-x-4" : ""}`} />
                </span>
              </button>
            )}
            {onOpenFeedback && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onOpenFeedback();
                }}
                className="w-full flex items-center gap-3 px-4 min-h-11 text-sm text-gray-700 dark:text-gray-200 hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-gray-700 dark:hover:text-gold-300 transition-colors"
              >
                <MessageSquarePlus className="w-4 h-4 flex-shrink-0" /> Report feedback
              </button>
            )}
          </div>

          <div className="border-t border-gray-100 dark:border-gray-700 py-1">
            <button
              type="button"
              role="menuitem"
              onClick={logout}
              className="w-full flex items-center gap-3 px-4 min-h-11 text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
            >
              <LogOut className="w-4 h-4 flex-shrink-0" />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
