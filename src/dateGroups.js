// Groups a newest-first list under plain "when" headings -- Today, Yesterday,
// This week, Last week, 2 weeks ago, Earlier this month, Last month, then one
// heading per older month ("September 2026"). Used by the phone lists, which
// show these headings instead of a date on every row (the exact date is in
// each item's details).

const DAY = 86400000;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const startOfWeek = (d) => {
  const s = startOfDay(d);
  return new Date(s.getTime() - ((s.getDay() + 6) % 7) * DAY); // Monday
};

export function whenLabel(value, now = new Date()) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Undated";
  const day = startOfDay(date);
  const today = startOfDay(now);
  const diffDays = Math.round((today - day) / DAY);
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";

  const thisWeek = startOfWeek(now);
  if (day >= thisWeek) return "This week";
  if (day >= new Date(thisWeek.getTime() - 7 * DAY)) return "Last week";
  if (day >= new Date(thisWeek.getTime() - 14 * DAY)) return "2 weeks ago";

  const sameMonth = day.getFullYear() === today.getFullYear() && day.getMonth() === today.getMonth();
  if (sameMonth) return "Earlier this month";
  const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  if (day.getFullYear() === lastMonth.getFullYear() && day.getMonth() === lastMonth.getMonth()) return "Last month";
  return day.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

// [{ label, items }], newest group first. Items are sorted newest-first
// before grouping, so each heading appears once even if the list arrives in
// another order (a heading appearing twice also broke React's list keys).
export function groupByWhen(items, getDate, now = new Date()) {
  const sorted = [...(items || [])].sort((a, b) => new Date(getDate(b)) - new Date(getDate(a)));
  const groups = [];
  for (const item of sorted) {
    const label = whenLabel(getDate(item), now);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}
