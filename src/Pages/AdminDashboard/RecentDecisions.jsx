import { useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Loader2, ArrowRight } from "lucide-react";
import api from "../../api";
import useCachedResource from "../../useCachedResource";
import { DECISIONS_CACHE_KEY, fetchDecisions } from "../../decisionHelpers";
import { groupByWhen } from "../../dateGroups";
import PersonInitials from "../../Reusable/PersonInitials";
import StatusIcon from "../../Reusable/StatusIcon";
import DecisionDetailsModal from "../../Reusable/DecisionDetailsModal";
import RejectReasonModal from "../Approvals/RejectReasonModal";

const DAY = 86400000;
// A decision waiting this long for approval gets a red dot: it may have been forgotten.
const FORGOTTEN_AFTER_DAYS = 3;
const SHOWN = 6;

const FILTERS = [
  { key: "all", label: "All", match: () => true },
  { key: "pending", label: "Needs approval", short: "Pending", match: (d) => d.status === "PENDING_APPROVAL" },
  { key: "approved", label: "Approved", match: (d) => d.status === "APPROVED" },
  { key: "rejected", label: "Rejected", match: (d) => d.status === "REJECTED" },
];

const daysWaiting = (d) => Math.floor((Date.now() - new Date(d.createdAt).getTime()) / DAY);
const isForgotten = (d) => d.status === "PENDING_APPROVAL" && daysWaiting(d) >= FORGOTTEN_AFTER_DAYS;

// A timeline, not a table (the full table is on the Decisions page): the
// latest decisions grouped under "Today", "Last week"... like Team Activity,
// each row showing who (initials), what (title + description) and its status
// sign. Filter chips on top -- "Needs approval" carries a count, and a red
// dot when something has waited FORGOTTEN_AFTER_DAYS or more. Clicking a
// decision opens it; someone allowed to approve it can Approve or Reject
// right there (this card replaced the separate Pending Approvals card).
export default function RecentDecisions() {
  const { user } = useOutletContext() || {};
  const { data: decisions, setData: setDecisions, loading } = useCachedResource(DECISIONS_CACHE_KEY, fetchDecisions);
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(null);
  const [rejecting, setRejecting] = useState(null);

  const all = useMemo(() => decisions || [], [decisions]);
  const pendingCount = all.filter((d) => d.status === "PENDING_APPROVAL").length;
  const anyForgotten = all.some(isForgotten);
  const shown = all.filter(FILTERS.find((f) => f.key === filter).match).slice(0, SHOWN);

  const replace = (updated) => setDecisions((prev) => (prev || []).map((d) => (d.id === updated.id ? updated : d)));
  const approve = async (id) => {
    const res = await api.post(`/decisions/${id}/approve/`);
    replace(res.data);
  };
  const reject = async (id, reason) => {
    const res = await api.post(`/decisions/${id}/reject/`, { reason });
    replace(res.data);
    setOpen(null);
  };

  return (
    <div className="bg-white dark:bg-gray-900 -mx-4 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="text-sm sm:text-lg font-bold text-gray-900 dark:text-gray-100">Recent Decisions</h2>
        <Link to="/decisions" className="inline-flex items-center gap-1 min-h-11 sm:min-h-0 text-xs sm:text-sm font-medium text-brand-600 dark:text-gold-400 hover:underline">
          View all <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Filter chips: on phones four equal columns that always fit the
          screen (no sideways scrolling), with "Pending" as the short label. */}
      <div className="grid grid-cols-4 gap-1.5 sm:flex sm:gap-2 pb-1 mb-1">
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`relative min-w-0 inline-flex items-center justify-center gap-1 sm:gap-1.5 min-h-9 px-1.5 sm:px-3 rounded-full text-[0.6875rem] sm:text-xs font-semibold border whitespace-nowrap transition-colors ${
                active
                  ? "bg-brand-500 border-brand-500 text-gold-200"
                  : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 hover:border-brand-500"
              }`}
            >
              {f.short ? (
                <>
                  <span className="sm:hidden">{f.short}</span>
                  <span className="hidden sm:inline">{f.label}</span>
                </>
              ) : (
                f.label
              )}
              {f.key === "pending" && pendingCount > 0 && (
                <span className="min-w-[1rem] h-4 sm:min-w-[1.125rem] sm:h-[1.125rem] px-1 rounded-full bg-red-500 text-white text-[0.625rem] font-bold leading-none flex items-center justify-center">
                  {pendingCount}
                </span>
              )}
              {f.key === "pending" && anyForgotten && !active && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-white dark:ring-gray-900" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-6 text-gray-900 dark:text-gray-100">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading decisions...
        </div>
      ) : shown.length === 0 ? (
        <p className="text-sm text-gray-900 dark:text-gray-100 py-6 text-center">
          {filter === "pending" ? "Nothing waiting for approval." : "No decisions here yet."}
        </p>
      ) : (
        <>
          <div className="flex flex-col">
            {groupByWhen(shown, (d) => d.createdAt).map((group) => (
              <section key={group.label}>
                <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-gold-700 dark:text-gold-400 pt-3 pb-1">{group.label}</h3>
                <ul className="flex flex-col divide-y divide-gray-100 dark:divide-gray-800">
                  {group.items.map((d) => (
                    <li key={d.id}>
                      <button
                        type="button"
                        onClick={() => setOpen(d)}
                        className="w-full text-left py-2.5 flex items-center justify-between gap-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors"
                      >
                        <span className="min-w-0 flex items-start gap-2.5">
                          <PersonInitials name={d.creator?.fullName} className="mt-0.5" />
                          <span className="min-w-0">
                            <span className="block text-sm font-medium text-gray-900 dark:text-gray-100 break-words">{d.title}</span>
                            {d.description && (
                              <span className="block text-xs text-gray-900 dark:text-gray-100 line-clamp-2 sm:line-clamp-1 break-words">
                                {d.description}
                              </span>
                            )}
                            {isForgotten(d) && (
                              <span className="block text-[0.6875rem] font-semibold text-red-600 dark:text-red-400">Waiting {daysWaiting(d)} days</span>
                            )}
                          </span>
                        </span>
                        <span className="flex-shrink-0 flex items-center gap-2">
                          {isForgotten(d) && <span className="w-2 h-2 rounded-full bg-red-500" aria-hidden="true" />}
                          <StatusIcon status={d.status} />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {/* What the signs mean */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-[0.6875rem] text-gray-900 dark:text-gray-100">
            <span className="inline-flex items-center gap-1"><StatusIcon status="APPROVED" className="w-3.5 h-3.5" /> Approved</span>
            <span className="inline-flex items-center gap-1"><StatusIcon status="REJECTED" className="w-3.5 h-3.5" /> Rejected</span>
            <span className="inline-flex items-center gap-1"><StatusIcon status="PENDING_APPROVAL" className="w-3.5 h-3.5" /> Needs approval</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Waiting {FORGOTTEN_AFTER_DAYS}+ days</span>
          </div>
        </>
      )}

      <DecisionDetailsModal
        decision={open}
        user={user}
        onClose={() => setOpen(null)}
        onApprove={approve}
        onRequestReject={(d) => setRejecting(d)}
        currency={user?.company_currency || "NGN"}
      />
      <RejectReasonModal decision={rejecting} onClose={() => setRejecting(null)} onRejected={reject} />
    </div>
  );
}
