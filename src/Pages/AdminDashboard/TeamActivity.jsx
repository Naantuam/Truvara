import { Loader2 } from "lucide-react";
import useCachedResource from "../../useCachedResource";
import { DASHBOARD_ACTIVITY_CACHE_KEY, fetchRecentActivity, getRelativeTime } from "../../dashboardHelpers";
import { groupByWhen } from "../../dateGroups";
import PersonInitials from "../../Reusable/PersonInitials";

export default function TeamActivity() {
  const { data: activity, loading } = useCachedResource(DASHBOARD_ACTIVITY_CACHE_KEY, fetchRecentActivity);
  const list = activity || [];

  return (
    <div className="bg-white dark:bg-gray-900 -mx-4 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5">
      <h2 className="text-sm sm:text-lg font-bold text-gray-900 dark:text-gray-100 mb-3 sm:mb-4">Team Activity</h2>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-6 text-gray-400 dark:text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading activity...
        </div>
      ) : list.length === 0 ? (
        <p className="text-sm text-gray-400 dark:text-gray-500 py-6 text-center">No recent activity.</p>
      ) : (
        // Grouped under "Today", "Yesterday", "Last week"... headings, with
        // the activities underneath. Only "Today" keeps a time on each row
        // ("2 hours ago"); in older groups the heading already says when.
        <div className="flex flex-col gap-4">
          {groupByWhen(list, (item) => item.createdAt).map((group) => (
            <section key={group.label}>
              <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-gold-700 dark:text-gold-400 mb-2">{group.label}</h3>
              <ul className="flex flex-col gap-2.5 sm:gap-3">
                {group.items.map((item) => (
                  <li key={item.id} className="flex items-start gap-2.5">
                    <PersonInitials name={item.actor} className="mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm text-gray-900 dark:text-gray-100 break-words">
                        <span className="font-semibold">{item.actor}</span> {item.action}
                        {item.target ? ` "${item.target}"` : ""}
                      </p>
                      {group.label === "Today" && (
                        <p className="text-[0.625rem] sm:text-[0.6875rem] text-gray-900 dark:text-gray-100 mt-0.5">{getRelativeTime(item.createdAt)}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
