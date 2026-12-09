import { useState, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { CheckCircle2, XCircle, ChevronRight, Loader2, Maximize2, X, Clock } from "lucide-react";
import { createPortal } from "react-dom";
import api from "../../api";
import DecisionDetailsModal from "../../Reusable/DecisionDetailsModal";
import RejectReasonModal from "./RejectReasonModal";
import { DECISIONS_CACHE_KEY, fetchDecisions } from "../../decisionHelpers";
import useCachedResource from "../../useCachedResource";
import { formatMoney, getCurrencyIcon } from "../../currencyHelpers";
import PersonInitials from "../../Reusable/PersonInitials";
import StatusIcon from "../../Reusable/StatusIcon";
import { groupByWhen } from "../../dateGroups";

export default function ApprovalsPage() {
  const { user } = useOutletContext() || {};
  const currency = user?.company_currency || "NGN";
  const CurrencyIcon = getCurrencyIcon(currency);
  const { data: decisions, setData: setDecisions, loading } = useCachedResource(DECISIONS_CACHE_KEY, fetchDecisions);
  const [detailsFor, setDetailsFor] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [approvingId, setApprovingId] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [tableExpanded, setTableExpanded] = useState(false);

  // There's one source of truth (GET /decisions/) -- Governance doesn't need
  // separate "pending"/"history" endpoints, just a status split client-side.
  const pending = useMemo(() => (decisions || []).filter((d) => d.status === "PENDING_APPROVAL"), [decisions]);
  const history = useMemo(
    () => (decisions || []).filter((d) => ["APPROVED", "REJECTED"].includes(d.status)),
    [decisions]
  );

  const approve = async (id) => {
    setActionError(null);
    setApprovingId(id);
    try {
      const res = await api.post(`/decisions/${id}/approve/`);
      setDecisions((prev) => (prev || []).map((d) => (d.id === id ? res.data : d)));
    } catch (err) {
      console.error(`Failed to approve decision ${id}:`, err);
      setActionError(err.response?.data?.detail || "Failed to approve decision.");
    } finally {
      setApprovingId(null);
    }
  };

  const reject = async (id, reason) => {
    const res = await api.post(`/decisions/${id}/reject/`, { reason });
    setDecisions((prev) => (prev || []).map((d) => (d.id === id ? res.data : d)));
  };

  // Decision History table, shown inline from sm up and, on phones, in the
  // full-screen "Expand" view (where it scrolls sideways if needed).
  const historyTable = (
    <table className="w-full text-sm">
    <thead>
      <tr className="text-left text-xs font-semibold text-gray-900 dark:text-gray-100 uppercase border-b border-gray-200 dark:border-gray-800">
        <th className="pb-2 pr-4">Decision</th>
        <th className="pb-2 pr-4">Description</th>
        <th className="pb-2 pr-4 w-px whitespace-nowrap">Est. Cost</th>
        <th className="pb-2 pr-4 w-px whitespace-nowrap">Date</th>
        <th className="pb-2 w-px"><span className="sr-only">Status</span></th>
      </tr>
    </thead>
    <tbody>
      {history.map((decision) => (
        <tr
          key={decision.id}
          onClick={() => setDetailsFor(decision)}
          className="border-b border-gray-100 dark:border-gray-800/60 last:border-0 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/60"
        >
          <td className="py-3 pr-4 text-gray-900 dark:text-gray-100">
            <div className="flex items-start gap-2.5">
            <PersonInitials name={decision.creator?.fullName} className="mt-0.5" />
            <div className="min-w-0">
            <p className="font-medium">{decision.title}</p>
            {decision.status === "APPROVED" && decision.approver && (
              <p className="text-xs text-green-600 dark:text-green-400 mt-0.5">Approved by {decision.approver.fullName}</p>
            )}
            {decision.status === "REJECTED" && decision.rejectionReason && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-0.5 line-clamp-1 break-words">Reason: {decision.rejectionReason}</p>
            )}
            </div>
            </div>
          </td>
          <td className="py-3 pr-4 text-gray-900 dark:text-gray-100 text-xs max-w-[20rem]"><p className="line-clamp-2 break-words">{decision.description || "—"}</p></td>
          <td className="py-3 pr-4 text-gray-900 dark:text-gray-100 text-xs whitespace-nowrap">{formatMoney(decision.expectedAmount, currency)}</td>
          <td className="py-3 pr-4 text-gray-900 dark:text-gray-100 text-xs whitespace-nowrap">{new Date(decision.createdAt).toLocaleDateString()}</td>
          <td className="py-3"><StatusIcon status={decision.status} /></td>
        </tr>
      ))}
    </tbody>
    </table>
  );

  return (
    <div className="w-full h-full overflow-auto overscroll-contain bg-gray-50 dark:bg-gray-950 p-4 sm:p-6 flex flex-col gap-4 sm:gap-6">
      {actionError && (
        <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950 border border-red-100 dark:border-red-900 rounded-lg px-3 py-2">
          {actionError}
        </p>
      )}

      <div className="flex items-center gap-2">
        <h2 className="text-sm sm:text-lg font-bold text-gray-900 dark:text-gray-100">Pending Review</h2>
        {!loading && (
          <span className="bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-400 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
            {pending.length}
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-6 text-gray-400 dark:text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading approvals...
        </div>
      ) : pending.length === 0 ? (
        <p className="text-sm text-gray-400 dark:text-gray-500 py-6 text-center">No pending approvals.</p>
      ) : (
        // Each waiting decision as a small receipt (same style as the details
        // windows): amber "Pending approval" tag clipped to the top, the
        // company and "DECISION RECORD", the title and estimated cost, the
        // details as receipt lines, a torn edge, and compact buttons below.
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-4 gap-y-6 pt-2">
          {pending.map((item) => {
            const reference = `DEC-${String(item.id || "").replace(/-/g, "").slice(0, 6).toUpperCase()}`;
            const lines = [
              ["Submitted by", item.creator?.fullName || "Unknown"],
              ["Date", new Date(item.createdAt).toLocaleDateString()],
              ["Reference", reference],
            ];
            return (
              <div key={item.id} className="flex flex-col">
                <div className="relative bg-white dark:bg-gray-900 rounded-t-xl shadow-sm border border-b-0 border-gray-200 dark:border-gray-800">
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.625rem] font-bold uppercase tracking-wider whitespace-nowrap shadow bg-amber-500 text-white">
                    <Clock className="w-3 h-3" /> Pending approval
                  </span>
                  <div className="px-5 pt-5 pb-2 text-center">
                    {user?.company_name && (
                      <p className="text-[0.625rem] font-semibold uppercase tracking-wider text-gray-900 dark:text-gray-100">{user.company_name}</p>
                    )}
                    <p className="text-[0.625rem] uppercase tracking-widest text-gold-700 dark:text-gold-400">Decision record</p>
                  </div>
                  <div className="mx-5 border-t border-dashed border-gray-300 dark:border-gray-700" />
                  <div className="px-5 py-3 text-center">
                    <p className="text-xs font-semibold text-gray-900 dark:text-gray-100 break-words">{item.title}</p>
                    <p className="mt-1 text-xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">{formatMoney(item.expectedAmount, currency)}</p>
                    <p className="text-[0.625rem] uppercase tracking-wider text-gray-900 dark:text-gray-100">Estimated cost</p>
                  </div>
                  <div className="mx-5 border-t border-dashed border-gray-300 dark:border-gray-700" />
                  <dl className="px-5 py-2">
                    {lines.map(([label, value]) => (
                      <div key={label} className="flex items-start justify-between gap-4 py-1">
                        <dt className="text-[0.625rem] uppercase tracking-wider font-semibold text-gray-900 dark:text-gray-100 flex-shrink-0 pt-0.5">{label}</dt>
                        <dd className={`text-right text-xs text-gray-900 dark:text-gray-100 break-words min-w-0 ${label === "Reference" ? "font-mono" : ""}`}>{value}</dd>
                      </div>
                    ))}
                  </dl>
                  {item.description && (
                    <>
                      <div className="mx-5 border-t border-dashed border-gray-300 dark:border-gray-700" />
                      <div className="px-5 py-3">
                        <p className="text-[0.625rem] uppercase tracking-wider font-semibold text-gray-900 dark:text-gray-100">Justification</p>
                        <p className="text-xs text-gray-900 dark:text-gray-100 mt-1 break-words line-clamp-3">{item.description}</p>
                      </div>
                    </>
                  )}
                </div>
                <div
                  aria-hidden="true"
                  className="h-3 text-white dark:text-gray-900"
                  style={{
                    background: "radial-gradient(circle at 0.625rem 100%, transparent 0.4rem, currentColor 0.45rem) repeat-x",
                    backgroundSize: "1.25rem 0.75rem",
                  }}
                />
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <button
                    onClick={() => approve(item.id)}
                    disabled={approvingId === item.id}
                    className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md text-xs font-semibold bg-green-600 text-white hover:bg-green-700 transition-colors disabled:opacity-50"
                  >
                    {approvingId === item.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    {approvingId === item.id ? "Approving..." : "Approve"}
                  </button>
                  <button
                    onClick={() => setRejecting(item)}
                    disabled={approvingId === item.id}
                    className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md text-xs font-semibold border border-red-300 dark:border-red-800 bg-white dark:bg-gray-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 transition-colors disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                  <button
                    onClick={() => setDetailsFor(item)}
                    className="ml-auto inline-flex items-center justify-center gap-1 h-8 px-3 rounded-md text-xs font-semibold border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    View full record <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="bg-white dark:bg-gray-900 -mx-4 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5">
        <h2 className="text-sm sm:text-lg font-bold text-gray-900 dark:text-gray-100 mb-3 sm:mb-4">Decision History</h2>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-6 text-gray-400 dark:text-gray-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading history...
          </div>
        ) : history.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500 py-6 text-center">No resolved decisions yet.</p>
        ) : (
          <>
                        {/* Phones: grouped under "Today", "Last week"... headings. */}
            <div className="sm:hidden flex justify-end -mt-1 -mb-1">
              <button
                type="button"
                onClick={() => setTableExpanded(true)}
                className="inline-flex items-center gap-1.5 min-h-11 px-2 text-xs font-semibold text-brand-600 dark:text-gold-400"
              >
                <Maximize2 className="w-4 h-4" /> Expand table
              </button>
            </div>
            <div className="sm:hidden flex flex-col">
              {groupByWhen(history, (decision) => decision.createdAt).map((group) => (
                <section key={group.label}>
                  <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-gold-700 dark:text-gold-400 pt-3 pb-1">{group.label}</h3>
                  <ul className="flex flex-col divide-y divide-gray-100 dark:divide-gray-800">
                    {group.items.map((decision) => (
                      <li key={decision.id}>
                        <button
                          type="button"
                          onClick={() => setDetailsFor(decision)}
                          className="w-full text-left py-3 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0 flex items-start gap-2.5">
                            <PersonInitials name={decision.creator?.fullName} className="mt-0.5" />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-gray-900 dark:text-gray-100 break-words">{decision.title}</p>
                              <p className="text-xs font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
                                {formatMoney(decision.expectedAmount, currency)}
                              </p>
                              {decision.status === "APPROVED" && decision.approver && (
                                <p className="text-xs text-green-600 dark:text-green-400 mt-0.5">Approved by {decision.approver.fullName}</p>
                              )}
                              {decision.status === "REJECTED" && decision.rejectionReason && (
                                <p className="text-xs text-red-600 dark:text-red-400 mt-0.5 break-words">Reason: {decision.rejectionReason}</p>
                              )}
                            </div>
                          </div>
                          <StatusIcon status={decision.status} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <div className="hidden sm:block overflow-x-auto">
              {historyTable}
          </div>
          </>
        )}
      </div>

      {tableExpanded &&
        createPortal(
          <div role="dialog" aria-label="Decision history table" className="fixed inset-0 z-[45] bg-white dark:bg-gray-950 flex flex-col">
            <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-gray-200 dark:border-gray-800">
              <p className="text-sm font-bold text-gray-900 dark:text-gray-100">Decision History ({history.length})</p>
              <button
                type="button"
                onClick={() => setTableExpanded(false)}
                aria-label="Close table"
                className="w-11 h-11 rounded-lg flex items-center justify-center text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {/* Scrolls both ways; turning the phone sideways shows the most. */}
            <div className="flex-1 overflow-auto overscroll-contain px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <div className="min-w-[44rem]">{historyTable}</div>
            </div>
          </div>,
          document.body
        )}

      <DecisionDetailsModal decision={detailsFor} onClose={() => setDetailsFor(null)} currency={currency} />
      <RejectReasonModal decision={rejecting} onClose={() => setRejecting(null)} onRejected={reject} />
    </div>
  );
}
