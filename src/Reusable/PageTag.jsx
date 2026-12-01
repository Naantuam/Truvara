// The small page label at the top of every app page (Dashboard, Decisions,
// ...): a compact pill in the company colours -- bright brand green with a
// gold dot and gold lettering -- instead of a large heading plus a subtitle
// line. Rendered by the Topbar on desktop and above the page on phones, from
// the titles in pageHeaders.js.
export default function PageTag({ title, className = "" }) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gold-200 shadow-sm ring-1 ring-gold-400/40 ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-gold-400" aria-hidden="true" />
      <h1 className="leading-none">{title}</h1>
    </div>
  );
}
