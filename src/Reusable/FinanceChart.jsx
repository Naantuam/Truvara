import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Maximize2, X } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { formatMoney, getCurrencySymbol } from "../currencyHelpers";

const DEBIT_COLOR = "#ea580c";
const CREDIT_COLOR = "#16a34a";
const X_AXIS_HEIGHT = 28; // chart margins the sticky axis labels line up with
const PLOT_TOP = 8;
const Y_AXIS_WIDTH = 44;

// Short axis amounts: ₦0, ₦850, ₦12K, ₦1.2M -- full amounts are in the tooltip.
function compactMoney(value, currency) {
  const n = Number(value) || 0;
  const short = new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(n);
  return `${getCurrencySymbol(currency)}${short}`;
}

// 0 and four even steps up to a round number at or above the biggest value
// (a tidy step size x a power of ten), shared by the sticky axis and
// the scrolling chart so both use the same scale.
function axisTicks(series) {
  const max = Math.max(0, ...series.flatMap((p) => [p.income, p.expense]));
  if (max <= 4) return [0, 1, 2, 3, 4];
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((f) => f * power).find((s) => s >= rough);
  return [0, 1, 2, 3, 4].map((i) => i * step);
}

function Legend() {
  return (
    <div className="flex items-center justify-center gap-4 text-xs font-medium">
      <span className="inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: CREDIT_COLOR }} /> Credits
      </span>
      <span className="inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: DEBIT_COLOR }} /> Debits
      </span>
    </div>
  );
}

function Lines() {
  return [
    <Line key="credit" type="monotone" dataKey="income" name="Credits" stroke={CREDIT_COLOR} strokeWidth={2} dot={false} />,
    <Line key="debit" type="monotone" dataKey="expense" name="Debits" stroke={DEBIT_COLOR} strokeWidth={2} dot={false} />,
  ];
}

// Phones: the amounts axis stays fixed on the left while the chart itself
// scrolls sideways underneath (about 1.75rem per day/month, starting at the
// most recent end), and an Expand button opens the whole chart full screen.
// Wider screens: the whole chart fits the card, nothing scrolls.
export default function FinanceChart({ series, currency, title }) {
  const [expanded, setExpanded] = useState(false);
  const scrollRef = useRef(null);
  const ticks = axisTicks(series);
  const domain = [0, ticks[ticks.length - 1]];
  const tooltip = <Tooltip formatter={(value) => formatMoney(value, currency)} />;
  const yAxisProps = { domain, ticks, tick: { fontSize: 11 }, tickFormatter: (v) => compactMoney(v, currency), width: Y_AXIS_WIDTH };

  // Open scrolled to the latest point.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [series.length]);

  useEffect(() => {
    if (!expanded) return undefined;
    const onKey = (e) => e.key === "Escape" && setExpanded(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [expanded]);

  return (
    <div>

      <div className="flex h-44 sm:h-64">
        {/* Sticky amounts axis, drawn as plain positioned labels (not a
            second recharts chart -- recharts won't draw an axis on its own).
            Each label sits exactly on its grid line: the plot area starts
            PLOT_TOP below the top and ends X_AXIS_HEIGHT above the bottom,
            the same margins the scrolling chart uses. */}
        <div className="relative flex-shrink-0 h-full" style={{ width: Y_AXIS_WIDTH }} aria-hidden="true">
          {ticks.map((v) => (
            <span
              key={v}
              className="absolute right-1.5 -translate-y-1/2 text-[0.6875rem] leading-none text-gray-500 dark:text-gray-400 whitespace-nowrap"
              style={{ top: `calc(${PLOT_TOP}px + (100% - ${PLOT_TOP + X_AXIS_HEIGHT}px) * ${1 - v / domain[1]})` }}
            >
              {compactMoney(v, currency)}
            </span>
          ))}
          <span
            className="absolute right-0 w-px bg-gray-300 dark:bg-gray-700"
            style={{ top: PLOT_TOP, bottom: X_AXIS_HEIGHT }}
          />
        </div>

        <div ref={scrollRef} className="flex-1 min-w-0 overflow-x-auto overscroll-x-contain">
          <div
            className="h-full min-w-[max(100%,var(--chart-w))] sm:min-w-0"
            style={{ "--chart-w": `${series.length * 1.75}rem` }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: PLOT_TOP, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-800" />
                <XAxis dataKey="label" height={X_AXIS_HEIGHT} tick={{ fontSize: 11 }} interval={0} />
                <YAxis {...yAxisProps} hide />
                {tooltip}
                {Lines()}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      {/* Legend, plus the Expand button on phones -- in the row under the
          chart, so it adds no empty space above it. */}
      <div className="flex items-center justify-between sm:justify-center gap-2 mt-1">
        <Legend />
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="sm:hidden inline-flex items-center gap-1.5 min-h-11 px-3 -mr-2 rounded-lg text-xs font-semibold text-brand-600 dark:text-gold-400 hover:bg-brand-50 dark:hover:bg-gray-800"
        >
          <Maximize2 className="w-4 h-4" /> Expand
        </button>
      </div>

      {expanded &&
        createPortal(
          <div role="dialog" aria-label={`${title} chart`} className="fixed inset-0 z-[60] bg-white dark:bg-gray-950 flex flex-col p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between gap-3 mb-3">
              <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{title}</p>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Close full screen chart"
                className="w-11 h-11 rounded-lg flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {/* Whole period at once; turning the phone sideways gives it the most room. */}
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-800" />
                  <XAxis dataKey="label" height={X_AXIS_HEIGHT} tick={{ fontSize: 10 }} minTickGap={4} />
                  <YAxis {...yAxisProps} />
                  {tooltip}
                  {Lines()}
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2">
              <Legend />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
