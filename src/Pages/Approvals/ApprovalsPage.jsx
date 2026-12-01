import { useState, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { CheckCircle2, XCircle, ChevronRight, User, DollarSign, Loader2 } from "lucide-react";
import api from "../../api";
import StatusBadge from "../../Reusable/StatusBadge";
import DecisionDetailsModal from "../../Reusable/DecisionDetailsModal";
import RejectReasonModal from "./RejectReasonModal";
import { decisionStatusLabel, DECISIONS_CACHE_KEY, fetchDecisions } from "../../decisionHelpers";
import useCachedResource from "../../useCachedResource";
import { formatMoney, getCurrencyIcon } from "../../currencyHelpers";
import PersonInitials from "../../Reusable/PersonInitials";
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {pending.map((item) => (
            <div key={item.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold text-gray-900 dark:text-gray-100">{item.title}</p>
                <span className="bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-400 text-xs font-medium px-2 py-1 rounded-full flex-shrink-0">
                  Pending
                </span>
              </div>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">{item.description}</p>

              <div className="flex items-center gap-2 text-sm text-gray-800 dark:text-gray-200 mt-3">
                <User className="w-4 h-4 text-gray-400 dark:text-gray-500" /> By {item.creator?.fullName || "Unknown"}
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-800 dark:text-gray-200 mt-1">
                <CurrencyIcon className="w-4 h-4 text-gray-400 dark:text-gray-500" /> Est. <span className="font-semibold text-gray-900 dark:text-gray-100">{formatMoney(item.expectedAmount, currency)}</span>
              </div>

              <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 mt-4">
                <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wide">Justification</p>
                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{item.description}</p>
              </div>

              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => approve(item.id)}
                  disabled={approvingId === item.id}
                  className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white text-sm font-medium rounded-lg py-2 hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {approvingId === item.id ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Approving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> Approve
                    </>
                  )}
                </button>
                <button
                  onClick={() => setRejecting(item)}
                  disabled={approvingId === item.id}
                  className="flex-1 flex items-center justify-center gap-2 border border-gray-300 dark:border-gray-700 text-red-600 dark:text-red-400 text-sm font-medium rounded-lg py-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" /> Reject
                </button>
                <button
                  onClick={() => setDetailsFor(item)}
                  className="w-9 flex items-center justify-center border border-gray-300 dark:border-gray-700 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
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
          {/* Phones: one stacked row per decision (tap to open). */}
          {/* Phones: grouped under "Today", "Last week"... headings instead of a
              date on every row; the exact date is in the details. */}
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
                        <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 mt-0.5">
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
                      <div className="flex-shrink-0 flex flex-col items-end gap-1">
                        <StatusBadge status={decisionStatusLabel(decision.status)} />
                      </div>
                    </button>
                  </li>
                ))}
                </ul>
              </section>
            ))}
          </div>
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-gray-400 dark:text-gray-500 uppercase border-b border-gray-100 dark:border-gray-800">
                  <th className="pb-2 pr-4">Decision</th>
                  <th className="pb-2 pr-4">Submitted By</th>
                  <th className="pb-2 pr-4">Est. Cost</th>
                  <th className="pb-2 pr-4">Date</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map((decision) => (
                  <tr
                    key={decision.id}
                    onClick={() => setDetailsFor(decision)}
                    className="border-b border-gray-50 dark:border-gray-800/60 last:border-0 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/60"
                  >
                    <td className="py-3 pr-4">
                      <p className="text-gray-900 dark:text-gray-100">{decision.title}</p>
                      {decision.status === "APPROVED" && decision.approver && (
                        <p className="text-xs text-green-600 dark:text-green-400 mt-0.5">Approved by {decision.approver.fullName}</p>
                      )}
                      {decision.status === "REJECTED" && decision.rejectionReason && (
                        <p className="text-xs text-red-600 dark:text-red-400 mt-0.5 truncate max-w-[280px]">
                          Reason: {decision.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-gray-800 dark:text-gray-200">{decision.creator?.fullName || "—"}</td>
                    <td className="py-3 pr-4 text-gray-800 dark:text-gray-200">{formatMoney(decision.expectedAmount, currency)}</td>
                    <td className="py-3 pr-4 text-gray-800 dark:text-gray-200">{new Date(decision.createdAt).toLocaleDateString()}</td>
                    <td className="py-3">
                      <StatusBadge status={decisionStatusLabel(decision.status)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      <DecisionDetailsModal decision={detailsFor} onClose={() => setDetailsFor(null)} currency={currency} />
      <RejectReasonModal decision={rejecting} onClose={() => setRejecting(null)} onRejected={reject} />
    </div>
  );
}
