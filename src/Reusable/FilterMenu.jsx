import { useEffect, useRef, useState } from "react";
import { MoreVertical, X } from "lucide-react";

// A three-dots button (Gmail-style toolbar) that opens every filter of a
// list in one place, grouped under small headings, each option a small pill.
//   sections: [{ title, value, onChange, options: [{ key, label }] }]
//   children: anything extra under the sections (e.g. custom date inputs)
//   active:   true when something differs from the defaults (shows a dot)
//   onReset:  "Clear filters" link
// Phones: opens as a sheet from the bottom. Wider screens: a dropdown.
export default function FilterMenu({ sections, children, active = false, onReset, label = "Filters" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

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

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label}
        title={label}
        className={`relative w-8 h-8 rounded-full flex items-center justify-center text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 ${
          open ? "bg-gray-100 dark:bg-gray-800" : ""
        }`}
      >
        <MoreVertical className="w-4 h-4" />
        {active && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-gold-500" aria-hidden="true" />}
      </button>

      {open && (
        <>
          <div className="sm:hidden fixed inset-0 z-40 bg-black/30" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            role="dialog"
            aria-label={label}
            className="fixed sm:absolute inset-x-0 bottom-0 sm:bottom-auto sm:inset-x-auto sm:left-0 sm:mt-1 z-50 sm:w-80 max-h-[80svh] sm:max-h-[70svh] overflow-y-auto overscroll-contain bg-white dark:bg-gray-900 border-t sm:border border-gray-200 dark:border-gray-700 rounded-t-2xl sm:rounded-xl shadow-xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-4"
          >
            <div className="sm:hidden mx-auto mb-3 w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-700" aria-hidden="true" />
            <div className="flex items-center justify-between gap-3 mb-2">
              <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{label}</p>
              <div className="flex items-center gap-1">
                {onReset && active && (
                  <button type="button" onClick={onReset} className="text-xs font-semibold text-brand-600 dark:text-gold-400 px-2 min-h-8 hover:underline">
                    Clear filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close filters"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {sections.map((s) => (
                <section key={s.title}>
                  <h3 className="text-[0.625rem] font-semibold uppercase tracking-wider text-gold-700 dark:text-gold-400 mb-1.5">{s.title}</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {s.options.map((o) => {
                      const on = s.value === o.key;
                      return (
                        <button
                          key={o.key}
                          type="button"
                          aria-pressed={on}
                          onClick={() => s.onChange(o.key)}
                          className={`min-h-7 px-2.5 rounded-full border text-[0.6875rem] font-semibold whitespace-nowrap transition-colors ${
                            on
                              ? "bg-brand-500 border-brand-500 text-gold-200"
                              : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 hover:border-brand-500"
                          }`}
                        >
                          {o.label}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
              {children}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
