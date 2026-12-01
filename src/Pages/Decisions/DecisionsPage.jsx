import { useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Search, Plus, ChevronRight, Send, Loader2 } from "lucide-react";
import api from "../../api";
import StatusBadge from "../../Reusable/StatusBadge";
import DecisionDetailsModal from "../../Reusable/DecisionDetailsModal";
import AddDecisionModal from "./AddDecisionModal";
import { decisionStatusLabel, canSubmitDecision, DECISIONS_CACHE_KEY, fetchDecisions } from "../../decisionHelpers";
import useCachedResource from "../../useCachedResource";
import { formatMoney } from "../../currencyHelpers";
import PersonInitials from "../../Reusable/PersonInitials";
import { groupByWhen } from "../../dateGroups";

export default function DecisionsPage() {
  const { user } = useOutletContext() || {};
  const currency = user?.company_currency || "NGN";
  const { data: decisions, setData: setDecisions, loading } = useCachedResource(DECISIONS_CACHE_KEY, fetchDecisions);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [detailsFor, setDetailsFor] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);

  const filtered = useMemo(() => {
    const list = decisions || [];
    const term = search.trim().toLowerCase();
    if (!term) return list;
    return list.filter(
      (d) => d.title?.toLowerCase().includes(term) || d.creator?.fullName?.toLowerCase().includes(term)
    );
  }, [decisions, search]);

  const handleCreated = async (payload) => {
    const res = await api.post("/decisions/", payload);
    setDecisions((prev) => [res.data, ...(prev || [])]);
  };

  const handleSubmit = async (id) => {
    setSubmittingId(id);
    try {
      const res = await api.post(`/decisions/${id}/submit/`);
      setDecisions((prev) => (prev || []).map((d) => (d.id === id ? res.data : d)));
    } catch (err) {
      console.error(`Failed to submit decision ${id}:`, err);
      alert(err.response?.data?.detail || "Failed to submit decision.");
    } finally {
      setSubmittingId(null);
    }
  };

  const applyUpdate = (updated) => {
    setDecisions((prev) => (prev || []).map((d) => (d.id === updated.id ? updated : d)));
    setDetailsFor(updated);
  };

  const handleUpdated = async (id, payload) => {
    const res = await api.patch(`/decisions/${id}/`, payload);
    applyUpdate(res.data);
  };

  const handleSetCoAuthor = async (id, coAuthorId) => {
    const res = await api.patch(`/decisions/${id}/co-author/`, { coAuthorId });
    applyUpdate(res.data);
  };

  return (
    <div className="w-full h-full overflow-auto overscroll-contain bg-gray-50 dark:bg-gray-950 p-4 sm:p-6 flex flex-col gap-4 sm:gap-6">
      <div className="flex justify-end">
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 bg-brand-600 text-white text-sm font-medium rounded-lg px-4 py-2 hover:bg-brand-700 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Decision
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search decisions..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div className="bg-white dark:bg-gray-900 -mx-4 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-6 text-gray-400 dark:text-gray-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading decisions...
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500 py-6 text-center">No decisions found.</p>
        ) : (
          <>
          {/* Phones: one stacked row per decision (tap to open). The six
              table columns below don't fit a phone's width. */}
          {/* Phones: grouped under "Today", "Last week"... headings instead of a
              date on every row; the exact date is in the details. */}
          <div className="sm:hidden flex flex-col">
            {groupByWhen(filtered, (decision) => decision.createdAt).map((group) => (
              <section key={group.label}>
                <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-gold-700 dark:text-gold-400 pt-3 pb-1">{group.label}</h3>
                <ul className="flex flex-col divide-y divide-gray-100 dark:divide-gray-800">
                {group.items.map((decision) => (
                  <li key={decision.id} className="py-3">
                    <button
                      type="button"
                      onClick={() => setDetailsFor(decision)}
                      className="w-full text-left flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 flex items-start gap-2.5">
                        <PersonInitials name={decision.creator?.fullName} className="mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100 break-words">{decision.title}</p>
                          <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 mt-0.5">
                            {formatMoney(decision.expectedAmount, currency)}
                          </p>
                        </div>
                      </div>
                      <div className="flex-shrink-0 flex flex-col items-end gap-1">
                        <StatusBadge status={decisionStatusLabel(decision.status)} />
                      </div>
                    </button>
                    {canSubmitDecision(decision, user) && (
                      <button
                        type="button"
                        onClick={() => handleSubmit(decision.id)}
                        disabled={submittingId === decision.id}
                        className="mt-2 inline-flex items-center gap-1.5 min-h-11 px-3 rounded-lg border border-brand-200 dark:border-gray-700 text-sm font-medium text-brand-600 dark:text-gold-400 disabled:opacity-50"
                      >
                        {submittingId === decision.id ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4" /> Submit for approval
                          </>
                        )}
                      </button>
                    )}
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
                  <th className="pb-2 w-24"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((decision) => (
                  <tr
                    key={decision.id}
                    className="border-b border-gray-50 dark:border-gray-800/60 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                  >
                    <td className="py-3 pr-4 cursor-pointer" onClick={() => setDetailsFor(decision)}>
                      <p className="text-gray-900 dark:text-gray-100">{decision.title}</p>
                      <p className="text-xs text-gray-700 dark:text-gray-300 truncate max-w-[17.5rem]">{decision.description}</p>
                    </td>
                    <td className="py-3 pr-4 text-gray-800 dark:text-gray-200">{decision.creator?.fullName || "—"}</td>
                    <td className="py-3 pr-4 text-gray-800 dark:text-gray-200">{formatMoney(decision.expectedAmount, currency)}</td>
                    <td className="py-3 pr-4 text-gray-800 dark:text-gray-200">{new Date(decision.createdAt).toLocaleDateString()}</td>
                    <td className="py-3">
                      <StatusBadge status={decisionStatusLabel(decision.status)} />
                    </td>
                    <td className="py-3 text-gray-300 dark:text-gray-600">
                      <div className="flex items-center gap-2 justify-end">
                        {canSubmitDecision(decision, user) && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSubmit(decision.id);
                            }}
                            disabled={submittingId === decision.id}
                            title="Submit for approval"
                            className="flex items-center gap-1 text-xs font-medium text-brand-600 dark:text-gold-400 hover:underline disabled:opacity-50"
                          >
                            {submittingId === decision.id ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Submitting...
                              </>
                            ) : (
                              <>
                                <Send className="w-3.5 h-3.5" /> Submit
                              </>
                            )}
                          </button>
                        )}
                        <ChevronRight className="w-4 h-4 cursor-pointer" onClick={() => setDetailsFor(decision)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      <AddDecisionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={handleCreated}
        currency={currency}
      />
      <DecisionDetailsModal
        decision={detailsFor}
        user={user}
        onClose={() => setDetailsFor(null)}
        onUpdated={handleUpdated}
        onSetCoAuthor={handleSetCoAuthor}
        currency={currency}
      />
    </div>
  );
}
