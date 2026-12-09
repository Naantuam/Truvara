import { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Check } from "lucide-react";

// accent: shows the value in colour (green; gold in dark mode) -- used for
// the company's details.
export default function SettingsRow({ label, value, onSave, type = "text", linkTo, options, accent = false }) {
  const valueClass = accent ? "text-sm font-semibold text-brand-400 dark:text-gold-300" : "text-sm text-gray-900 dark:text-gray-200";
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const displayValue = options
    ? options.find((o) => (typeof o === "object" ? o.value === value : o === value))?.label || value
    : value;

  if (linkTo) {
    return (
      <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-800 last:border-0">
        <div>
          <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{label}</p>
          <p className={valueClass}>{displayValue}</p>
        </div>
        <Link to={linkTo} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-brand-500 bg-brand-50 text-brand-600 text-sm font-semibold shadow-sm hover:bg-brand-500 hover:text-white active:scale-95 transition dark:border-gold-500/40 dark:bg-gold-500/10 dark:text-gold-200 dark:hover:bg-brand-500 dark:hover:border-brand-500 dark:hover:text-gold-300">
          <Pencil className="w-3.5 h-3.5" /> Edit
        </Link>
      </div>
    );
  }

  const handleSave = async () => {
    await onSave(draft);
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-800 last:border-0 gap-4">
        <div className="flex-1">
          <p className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-1">{label}</p>
          {options ? (
            <select
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {options.map((opt) => {
                const val = typeof opt === "object" ? opt.value : opt;
                const lbl = typeof opt === "object" ? opt.label : opt;
                return (
                  <option key={val} value={val}>
                    {lbl}
                  </option>
                );
              })}
            </select>
          ) : (
            <input
              type={type}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          )}
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-brand-500 text-white text-sm font-semibold shadow-sm hover:bg-brand-600 active:scale-95 transition dark:text-gold-200"
          >
            <Check className="w-3.5 h-3.5" /> Save
          </button>
          <button
            type="button"
            onClick={() => { setDraft(value); setEditing(false); }}
            className="h-8 px-3 rounded-lg border border-gray-300 dark:border-gray-700 text-sm font-semibold text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 active:scale-95 transition"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-800 last:border-0">
      <div>
        <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{label}</p>
        <p className={valueClass}>{displayValue}</p>
      </div>
      <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-brand-500 bg-brand-50 text-brand-600 text-sm font-semibold shadow-sm hover:bg-brand-500 hover:text-white active:scale-95 transition dark:border-gold-500/40 dark:bg-gold-500/10 dark:text-gold-200 dark:hover:bg-brand-500 dark:hover:border-brand-500 dark:hover:text-gold-300">
        <Pencil className="w-3.5 h-3.5" /> Edit
      </button>
    </div>
  );
}
