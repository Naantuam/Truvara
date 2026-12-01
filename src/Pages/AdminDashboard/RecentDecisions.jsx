import { Loader2 } from "lucide-react";
import StatusBadge from "../../Reusable/StatusBadge";
import useCachedResource from "../../useCachedResource";
import { DECISIONS_CACHE_KEY, fetchDecisions, decisionStatusLabel } from "../../decisionHelpers";
import PersonInitials from "../../Reusable/PersonInitials";
import { groupByWhen } from "../../dateGroups";

export default function RecentDecisions() {
  const { data: decisions, loading } = useCachedResource(DECISIONS_CACHE_KEY, fetchDecisions);
  // Already ordered newest-first by the backend -- just take the top few.
  const recent = (decisions || []).slice(0, 5);

  return (
    <div className="bg-white dark:bg-gray-900 -mx-4 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5">
      <h2 className="text-sm sm:text-lg font-bold text-gray-900 dark:text-gray-100 mb-3 sm:mb-4">Recent Decisions</h2>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-6 text-gray-400 dark:text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading decisions...
        </div>
      ) : recent.length === 0 ? (
        <p className="text-sm text-gray-400 dark:text-gray-500 py-6 text-center">No decisions logged yet.</p>
      ) : (
        <>
        {/* Phones: one stacked row per decision -- four table columns don't
            fit a phone's width and pushed the page sideways. */}
        {/* Phones: grouped under "Today", "Last week"... headings instead of a
            date on every row; the exact date is in the details. */}
        <div className="sm:hidden flex flex-col">
          {groupByWhen(recent, (decision) => decision.createdAt).map((group) => (
            <section key={group.label}>
              <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-gold-700 dark:text-gold-400 pt-3 pb-1">{group.label}</h3>
              <ul className="flex flex-col divide-y divide-gray-100 dark:divide-gray-800">
              {group.items.map((decision) => (
                <li key={decision.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex items-center gap-2.5">
                    <PersonInitials name={decision.creator?.fullName} />
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100 break-words">{decision.title}</p>
                  </div>
                  <div className="flex-shrink-0 flex flex-col items-end gap-1">
                    <StatusBadge status={decisionStatusLabel(decision.status)} />
                  </div>
                </li>
              ))}
              </ul>
            </section>
          ))}
        </div>
        <table className="hidden sm:table w-full text-sm">
          <thead>
            <tr className="text-left text-xs font-medium text-gray-400 dark:text-gray-500 uppercase border-b border-gray-100 dark:border-gray-800">
              <th className="pb-2 pr-4">Decision</th>
              <th className="pb-2 pr-4">Owner</th>
              <th className="pb-2 pr-4">Date</th>
              <th className="pb-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((decision) => (
              <tr key={decision.id} className="border-b border-gray-50 dark:border-gray-800/60 last:border-0">
                <td className="py-3 pr-4 text-gray-900 dark:text-gray-100 truncate max-w-[200px]">{decision.title}</td>
                <td className="py-3 pr-4 text-gray-800 dark:text-gray-200">{decision.creator?.fullName || "—"}</td>
                <td className="py-3 pr-4 text-gray-800 dark:text-gray-200">{new Date(decision.createdAt).toLocaleDateString()}</td>
                <td className="py-3">
                  <StatusBadge status={decisionStatusLabel(decision.status)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </>
      )}
    </div>
  );
}
