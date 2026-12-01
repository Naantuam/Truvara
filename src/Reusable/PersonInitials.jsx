import { initialsFor } from "../nameHelpers";

// A person as a small initials circle in the company colours (green with
// gold letters, like the Topbar profile button). Used in lists on phones in
// place of full names; the full name is in the tooltip and for screen readers.
export default function PersonInitials({ name, className = "" }) {
  const label = name || "Unassigned";
  return (
    <span
      title={label}
      aria-label={label}
      className={`w-6 h-6 flex-shrink-0 rounded-full bg-brand-500 text-gold-200 text-[0.5625rem] font-bold leading-none flex items-center justify-center ${className}`}
    >
      {name ? initialsFor(name) : "–"}
    </span>
  );
}
