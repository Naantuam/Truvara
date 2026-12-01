// Date ranges for filters (Reusable/DateRangeFilter.jsx) and the finance
// chart that reads them. A range is { preset, kind, start, end }:
//   preset: "week" | "month" | "year" (the current one) or "custom"
//   kind (custom only): "range" | "month" | "year"
//   start/end: UTC midnight Dates, both days included.
// Transactions carry their date as an ISO timestamp at UTC midnight, so all
// comparisons use UTC calendar days -- the same convention the chart used
// before.

const DAY = 86400000;

export const utcDay = (y, m, d) => new Date(Date.UTC(y, m, d));
export const todayUtc = (now = new Date()) => utcDay(now.getFullYear(), now.getMonth(), now.getDate());
export const dayKey = (d) => d.toISOString().slice(0, 10);
const monthKey = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;

// "No date limit" -- offered by filters that pass allowAll (e.g. the
// Transactions list, where starting on "this month" would hide older entries).
export const ALL_DATES = { preset: "all" };

export const PRESETS = [
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
  { key: "year", label: "This year" },
];

// The current week (Monday to Sunday), month or year.
export function presetRange(preset, now = new Date()) {
  const t = todayUtc(now);
  if (preset === "week") {
    const sinceMonday = (t.getUTCDay() + 6) % 7;
    const start = new Date(t.getTime() - sinceMonday * DAY);
    return { preset, start, end: new Date(start.getTime() + 6 * DAY) };
  }
  const y = t.getUTCFullYear();
  if (preset === "year") return { preset, start: utcDay(y, 0, 1), end: utcDay(y, 11, 31) };
  const m = t.getUTCMonth();
  return { preset: "month", start: utcDay(y, m, 1), end: utcDay(y, m + 1, 0) };
}

export const monthRange = (y, m) => ({ preset: "custom", kind: "month", start: utcDay(y, m, 1), end: utcDay(y, m + 1, 0) });
export const yearRange = (y) => ({ preset: "custom", kind: "year", start: utcDay(y, 0, 1), end: utcDay(y, 11, 31) });

// From two "YYYY-MM-DD" values (as date inputs give them); swapped if the
// end comes first. Returns null if either is missing or invalid.
export function customRange(fromKey, toKey) {
  const parse = (k) => {
    const [y, m, d] = String(k || "").split("-").map(Number);
    return y && m && d ? utcDay(y, m - 1, d) : null;
  };
  let start = parse(fromKey);
  let end = parse(toKey);
  if (!start || !end) return null;
  if (end < start) [start, end] = [end, start];
  return { preset: "custom", kind: "range", start, end };
}

const fmt = (d, opts) => d.toLocaleDateString(undefined, { timeZone: "UTC", ...opts });

// "November 2026", "2026", "Nov 24 – Nov 30, 2026", "Nov 3, 2025 – Jan 14, 2026".
export function rangeLabel(range) {
  if (range.preset === "all") return "All dates";
  const { start, end } = range;
  if (range.preset === "month" || range.kind === "month") return fmt(start, { month: "long", year: "numeric" });
  if (range.preset === "year" || range.kind === "year") return String(start.getUTCFullYear());
  if (dayKey(start) === dayKey(end)) return fmt(start, { month: "short", day: "numeric", year: "numeric" });
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const from = fmt(start, sameYear ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
  return `${from} – ${fmt(end, { month: "short", day: "numeric", year: "numeric" })}`;
}

// For "All dates" charts: from the earliest approved transaction to today
// (or just this month when there are none yet).
export function spanOfTransactions(transactions, now = new Date()) {
  const dates = (transactions || [])
    .filter((t) => t.status === "APPROVED" && !t.isVoided)
    .map((t) => new Date(t.occurredAt))
    .filter((d) => !Number.isNaN(d.getTime()));
  if (!dates.length) return presetRange("month", now);
  const first = new Date(Math.min(...dates));
  const start = utcDay(first.getUTCFullYear(), first.getUTCMonth(), first.getUTCDate());
  const today = todayUtc(now);
  return { preset: "custom", kind: "range", start: start < today ? start : today, end: today };
}

// Whether an ISO date (e.g. a transaction's occurredAt) falls in the range.
export function inRange(iso, range) {
  if (range.preset === "all") return true;
  const d = new Date(iso);
  return d >= range.start && d < new Date(range.end.getTime() + DAY);
}

// Income/expense per day (ranges up to ~2 months) or per month (longer),
// plus totals, for approved, non-voided transactions inside the range.
export function computeProgression(transactions, range) {
  const list = (transactions || []).filter((t) => t.status === "APPROVED" && !t.isVoided);
  const { start, end } = range;
  const days = Math.round((end - start) / DAY) + 1;
  const monthly = days > 62;

  const buckets = [];
  if (monthly) {
    const multiYear = start.getUTCFullYear() !== end.getUTCFullYear();
    for (let d = utcDay(start.getUTCFullYear(), start.getUTCMonth(), 1); d <= end; d = utcDay(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)) {
      buckets.push({ key: monthKey(d), label: fmt(d, multiYear ? { month: "short", year: "2-digit" } : { month: "short" }) });
    }
  } else {
    const sameMonth = start.getUTCFullYear() === end.getUTCFullYear() && start.getUTCMonth() === end.getUTCMonth();
    for (let i = 0; i < days; i++) {
      const d = new Date(start.getTime() + i * DAY);
      const label = days <= 7 ? fmt(d, { weekday: "short" }) : sameMonth ? String(d.getUTCDate()) : fmt(d, { month: "short", day: "numeric" });
      buckets.push({ key: dayKey(d), label });
    }
  }

  const byKey = new Map(buckets.map((b) => [b.key, { ...b, income: 0, expense: 0 }]));
  for (const t of list) {
    const d = new Date(t.occurredAt);
    if (d < start || d >= new Date(end.getTime() + DAY)) continue;
    const bucket = byKey.get(monthly ? monthKey(d) : dayKey(d));
    if (!bucket) continue;
    if (t.type === "INCOME") bucket.income += Number(t.amount || 0);
    else bucket.expense += Number(t.amount || 0);
  }

  const series = buckets.map((b) => byKey.get(b.key));
  const totals = series.reduce(
    (acc, b) => ({ totalIncome: acc.totalIncome + b.income, totalExpense: acc.totalExpense + b.expense }),
    { totalIncome: 0, totalExpense: 0 }
  );
  return { series, ...totals };
}
