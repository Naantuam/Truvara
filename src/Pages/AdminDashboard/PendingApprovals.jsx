import { Link } from "react-router-dom";
import { Loader2, ArrowRight } from "lucide-react";
import useCachedResource from "../../useCachedResource";
import { DECISIONS_CACHE_KEY, fetchDecisions } from "../../decisionHelpers";
import PersonInitials from "../../Reusable/PersonInitials";
import { groupByWhen } from "../../dateGroups";

// Read-only preview -- actually approving/rejecting (with its confirm-before-
// reject step) lives on the Approvals page, not duplicated here.
export default function PendingApprovals() {
  const { data: decisions, loading } = useCachedResource(DECISIONS_CACHE_KEY, fetchDecisions);
  const pending = (decisions || []).filter((d) => d.status === "PENDING_APPROVAL");

  return (
    <div className="bg-white dark:bg-gray-900 -mx-4 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <h2 className="text-sm sm:text-lg font-bold text-gray-900 dark:text-gray-100">Pending Approvals</h2>
        {pending.length > 0 && (
          <Link to="/approvals" className="text-sm font-medium text-brand-600 dark:text-gold-400 hover:underline flex items-center gap-1">
            Review all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-6 text-gray-400 dark:text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading approvals...
        </div>
      ) : pending.length === 0 ? (
        <p className="text-sm text-gray-400 dark:text-gray-500 py-6 text-center">No pending approvals.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {/* Grouped under "Today", "Last week"... on phones (headings hidden
              from sm up, where each row shows its date instead). */}
          {groupByWhen(pending.slice(0, 5), (item) => item.createdAt).map((group) => (
            <section key={group.label} className="flex flex-col gap-2 sm:gap-3">
              <h3 className="sm:hidden text-[0.6875rem] font-semibold uppercase tracking-wider text-gold-700 dark:text-gold-400">{group.label}</h3>
              {group.items.map((item) => (
                <Link
                  key={item.id}
                  to="/approvals"
                  className="flex items-center justify-between gap-3 border border-gray-100 dark:border-gray-800 rounded-lg p-3 sm:p-4 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors"
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    <PersonInitials name={item.creator?.fullName} className="sm:hidden" />
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-medium text-gray-900 dark:text-gray-100 break-words">{item.title}</p>
                      <p className="hidden sm:block text-xs text-gray-700 dark:text-gray-300 mt-0.5">By {item.creator?.fullName || "Unknown"}</p>
                    </div>
                  </div>
                  <span className="hidden sm:inline flex-shrink-0 text-[0.6875rem] text-gray-800 dark:text-gray-200 whitespace-nowrap">{new Date(item.createdAt).toLocaleDateString()}</span>
                </Link>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
