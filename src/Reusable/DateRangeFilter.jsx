import { useEffect, useRef, useState } from "react";
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import {
  PRESETS,
  ALL_DATES,
  presetRange,
  monthRange,
  yearRange,
  customRange,
  rangeLabel,
  dayKey,
  todayUtc,
} from "../dateRange";

const MONTHS = Array.from({ length: 12 }, (_, m) =>
  new Date(Date.UTC(2000, m, 1)).toLocaleDateString(undefined, { month: "short", timeZone: "UTC" })
);
const CUSTOM_TABS = [
  { key: "range", label: "Dates" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
];

// One button that opens a short list: This week / This month / This year
// (always the current one), or Custom -- pick a date range on a calendar, a
// particular month, or a particular year. Reusable: give it a range from
// dateRange.js and get the new range back through onChange.
//
// Phones: the list opens as a sheet from the bottom of the screen with full
// size tap targets. Wider screens: a dropdown under the button.
// allowAll adds "All dates" at the top of the list (no date limit).
// compact: a small text button for a toolbar ("December 2026" with a
// calendar and an arrow) instead of the bordered box.
export default function DateRangeFilter({ value, onChange, align = "right", allowAll = false, compact = false }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState("list"); // "list" | "custom"
  const [tab, setTab] = useState("range");
  const today = todayUtc();
  // "All dates" has no start/end; the custom pickers then start from this month.
  const base = value.start ? value : presetRange("month");
  const [from, setFrom] = useState(dayKey(base.start));
  const [to, setTo] = useState(dayKey(base.end));
  const [pickYear, setPickYear] = useState(base.start.getUTCFullYear());
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const openPanel = () => {
    setView(value.preset === "custom" ? "custom" : "list");
    setTab(value.kind || "range");
    setFrom(dayKey(base.start));
    setTo(dayKey(base.end));
    setPickYear(base.start.getUTCFullYear());
    setOpen(true);
  };
  const choose = (range) => {
    onChange(range);
    setOpen(false);
  };

  const presetName = value.preset === "all" ? null : PRESETS.find((p) => p.key === value.preset)?.label;
  const applyRange = customRange(from, to);
  const thisYear = today.getUTCFullYear();
  const years = Array.from({ length: 6 }, (_, i) => thisYear - 5 + i);
  const isCurrentMonth = (m) =>
    value.kind === "month" && value.start.getUTCFullYear() === pickYear && value.start.getUTCMonth() === m;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openPanel())}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={compact ? `Dates: ${value.preset === "all" ? "All dates" : rangeLabel(value)}` : undefined}
        className={compact
          ? `min-w-0 inline-flex items-center gap-1 h-8 pl-1.5 pr-1 rounded-full text-[0.6875rem] sm:text-xs font-semibold text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors ${open ? "bg-gray-100 dark:bg-gray-800" : ""}`
          : "inline-flex items-center gap-1.5 sm:gap-2 min-h-11 sm:min-h-0 max-w-[9.5rem] sm:max-w-none px-2.5 sm:px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200 hover:border-brand-500 transition-colors"}
      >
        <Calendar className={`${compact ? "w-3.5 h-3.5" : "w-4 h-4"} flex-shrink-0 text-brand-600 dark:text-gold-400`} />
        {/* Phones show just "This month" (or the custom range, cut short if
            long); wider screens add the actual dates. */}
        <span className="text-left truncate">
          {compact ? (
            value.preset === "all" ? "All dates" : rangeLabel(value)
          ) : presetName ? (
            <>
              <span className="font-semibold">{presetName}</span>
              <span className="hidden sm:inline"> · {rangeLabel(value)}</span>
            </>
          ) : (
            rangeLabel(value)
          )}
        </span>
        <ChevronDown className={`${compact ? "w-3.5 h-3.5" : "w-4 h-4"} flex-shrink-0 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <>
          {/* Phones: dimmed backdrop behind the bottom sheet. */}
          <div className="sm:hidden fixed inset-0 z-40 bg-black/40" onClick={() => setOpen(false)} />
          <div
            role="dialog"
            aria-label="Choose a date range"
            className={`fixed inset-x-0 bottom-0 z-50 rounded-t-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:mt-2 sm:w-80 sm:rounded-xl ${
              align === "right" ? "sm:right-0" : "sm:left-0"
            } bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-xl p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]`}
          >
            <div className="sm:hidden mx-auto mb-2 h-1 w-10 rounded-full bg-gray-300 dark:bg-gray-700" aria-hidden="true" />

            {view === "list" ? (
              <ul className="flex flex-col">
                {allowAll && (
                  <li>
                    <button
                      type="button"
                      onClick={() => choose(ALL_DATES)}
                      className={`w-full min-h-12 px-3 py-2 rounded-lg flex items-center justify-between text-left transition-colors ${
                        value.preset === "all" ? "bg-brand-50 dark:bg-brand-500/20" : "hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}
                    >
                      <span>
                        <span className="block text-sm font-semibold text-gray-900 dark:text-gray-100">All dates</span>
                        <span className="block text-xs text-gray-500 dark:text-gray-400">Everything recorded</span>
                      </span>
                      {value.preset === "all" && <Check className="w-4 h-4 text-brand-600 dark:text-gold-400" />}
                    </button>
                  </li>
                )}
                {PRESETS.map((p) => {
                  const r = presetRange(p.key);
                  const selected = value.preset === p.key;
                  return (
                    <li key={p.key}>
                      <button
                        type="button"
                        onClick={() => choose(r)}
                        className={`w-full min-h-12 px-3 py-2 rounded-lg flex items-center justify-between text-left transition-colors ${
                          selected ? "bg-brand-50 dark:bg-brand-500/20" : "hover:bg-gray-50 dark:hover:bg-gray-800"
                        }`}
                      >
                        <span>
                          <span className="block text-sm font-semibold text-gray-900 dark:text-gray-100">{p.label}</span>
                          <span className="block text-xs text-gray-500 dark:text-gray-400">{rangeLabel(r)}</span>
                        </span>
                        {selected && <Check className="w-4 h-4 text-brand-600 dark:text-gold-400" />}
                      </button>
                    </li>
                  );
                })}
                <li className="mt-1 pt-1 border-t border-gray-100 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => setView("custom")}
                    className={`w-full min-h-12 px-3 py-2 rounded-lg flex items-center justify-between text-left transition-colors ${
                      value.preset === "custom" ? "bg-brand-50 dark:bg-brand-500/20" : "hover:bg-gray-50 dark:hover:bg-gray-800"
                    }`}
                  >
                    <span>
                      <span className="block text-sm font-semibold text-gray-900 dark:text-gray-100">Custom</span>
                      <span className="block text-xs text-gray-500 dark:text-gray-400">
                        {value.preset === "custom" ? rangeLabel(value) : "Pick dates, a month or a year"}
                      </span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </button>
                </li>
              </ul>
            ) : (
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setView("list")}
                  className="self-start inline-flex items-center gap-1 min-h-11 sm:min-h-0 text-sm font-medium text-brand-600 dark:text-gold-400"
                >
                  <ChevronLeft className="w-4 h-4" /> Back
                </button>

                <div className="grid grid-cols-3 p-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-sm font-medium">
                  {CUSTOM_TABS.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setTab(t.key)}
                      className={`min-h-10 sm:min-h-0 py-1.5 rounded-md transition-colors ${
                        tab === t.key
                          ? "bg-brand-500 text-gold-200 shadow-sm"
                          : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {tab === "range" && (
                  <div className="flex flex-col gap-3">
                    {/* The browser's own calendar opens from each field --
                        on phones that is the familiar system date picker. */}
                    <label className="flex flex-col gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                      From
                      <input
                        type="date"
                        value={from}
                        max={to || undefined}
                        onChange={(e) => setFrom(e.target.value)}
                        className="min-h-11 px-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                      To
                      <input
                        type="date"
                        value={to}
                        min={from || undefined}
                        onChange={(e) => setTo(e.target.value)}
                        className="min-h-11 px-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={!applyRange}
                      onClick={() => applyRange && choose(applyRange)}
                      className="min-h-11 rounded-lg bg-brand-500 hover:bg-brand-600 text-gold-100 text-sm font-semibold disabled:opacity-50 transition-colors"
                    >
                      Apply
                    </button>
                  </div>
                )}

                {tab === "month" && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setPickYear((y) => y - 1)}
                        aria-label="Previous year"
                        className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{pickYear}</span>
                      <button
                        type="button"
                        onClick={() => setPickYear((y) => y + 1)}
                        disabled={pickYear >= thisYear}
                        aria-label="Next year"
                        className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {MONTHS.map((name, m) => {
                        const future = pickYear > thisYear || (pickYear === thisYear && m > today.getUTCMonth());
                        return (
                          <button
                            key={name}
                            type="button"
                            disabled={future}
                            onClick={() => choose(monthRange(pickYear, m))}
                            className={`min-h-11 sm:min-h-9 rounded-lg text-sm font-medium transition-colors disabled:opacity-30 ${
                              isCurrentMonth(m)
                                ? "bg-brand-500 text-gold-200"
                                : "bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-brand-50 dark:hover:bg-gray-700"
                            }`}
                          >
                            {name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {tab === "year" && (
                  <div className="grid grid-cols-3 gap-2">
                    {years.map((y) => (
                      <button
                        key={y}
                        type="button"
                        onClick={() => choose(yearRange(y))}
                        className={`min-h-11 sm:min-h-9 rounded-lg text-sm font-medium transition-colors ${
                          value.kind === "year" && value.start.getUTCFullYear() === y
                            ? "bg-brand-500 text-gold-200"
                            : "bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-brand-50 dark:hover:bg-gray-700"
                        }`}
                      >
                        {y}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
