import { useState, useMemo } from "react";
import { useSearchParams, useOutletContext } from "react-router-dom";
import { Plus, X, Loader2, Search, Maximize2, ChevronDown } from "lucide-react";
import { createPortal } from "react-dom";
import api from "../../api";
import { TASKS_CACHE_KEY, fetchTasks } from "../../taskHelpers";
import useCachedResource from "../../useCachedResource";
import AddActionModal from "./AddActionModal";
import TaskDetailsModal from "./TaskDetailsModal";
import PersonInitials from "../../Reusable/PersonInitials";
import StatusIcon from "../../Reusable/StatusIcon";

export default function ActionsPage() {
  const { user } = useOutletContext() || {};
  const { data: tasks, setData: setTasks, loading } = useCachedResource(TASKS_CACHE_KEY, fetchTasks);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTask, setActiveTask] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const assigneeFilter = searchParams.get("assignee");
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("All");
  const [tableExpanded, setTableExpanded] = useState(false);

  // Search matches the action, the decision it came from, the assignee and
  // the outcome -- on top of the assignee filter from Responsibilities.
  const filtered = useMemo(() => {
    let list = tasks || [];
    if (assigneeFilter) list = list.filter((t) => t.assignee?.id === assigneeFilter);
    if (priority !== "All") list = list.filter((t) => (t.priority || "None") === priority);
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((t) =>
        [t.title, t.decision?.title, t.assignee?.fullName, t.outcome].some((v) => v && v.toLowerCase().includes(q))
      );
    }
    return list;
  }, [tasks, assigneeFilter, search, priority]);
  // Priorities actually in use, for the filter in the Priority heading.
  const priorities = useMemo(
    () => [...new Set((tasks || []).map((t) => t.priority || "None"))].sort(),
    [tasks]
  );

  const active = filtered.filter((t) => t.status !== "COMPLETED");
  const completed = filtered.filter((t) => t.status === "COMPLETED");
  const assigneeName = assigneeFilter ? (tasks || []).find((t) => t.assignee?.id === assigneeFilter)?.assignee?.fullName : null;

  const handleCreated = async (payload) => {
    const res = await api.post("/tasks/", payload);
    setTasks((prev) => [res.data, ...(prev || [])]);
  };

  const handleStatusChanged = async (id, status, outcome) => {
    const res = await api.post(`/tasks/${id}/status/`, { status, outcome });
    setTasks((prev) => (prev || []).map((t) => (t.id === id ? res.data : t)));
    setActiveTask(res.data);
  };

  // The two tables, shown inline from sm up and, on phones, in the
  // full-screen "Expand" view (where they scroll sideways if needed).
  const activeTable = (
    <table className="w-full text-sm">
    <thead>
      <tr className="text-left text-xs font-semibold text-gray-900 dark:text-gray-100 uppercase border-b border-gray-200 dark:border-gray-800">
        <th className="pb-2 pr-4">Action</th>
        {/* Priority filter in its own column heading (as Category on
            Transactions): "PRIORITY" when showing all, else the choice. */}
        <th className="pb-2 pr-6 w-px whitespace-nowrap">
          <label className="relative inline-flex items-center cursor-pointer">
            <span className="sr-only">Filter by priority</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className={`appearance-none bg-transparent pr-4 text-xs font-semibold uppercase cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500 rounded ${
                priority === "All" ? "text-gray-900 dark:text-gray-100" : "text-brand-600 dark:text-gold-400"
              }`}
            >
              <option value="All">Priority</option>
              {priorities.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-0 w-3.5 h-3.5" />
          </label>
        </th>
        <th className="pb-2 pr-6 w-px whitespace-nowrap">Due</th>
        <th className="pb-2 w-px"><span className="sr-only">Status</span></th>
      </tr>
    </thead>
    <tbody>
      {active.map((t) => (
        <tr
          key={t.id}
          onClick={() => setActiveTask(t)}
          className="border-b border-gray-100 dark:border-gray-800/60 last:border-0 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/60"
        >
          {/* Who it's assigned to: initials beside the title (full name on hover). */}
          <td className="py-3 pr-4 text-gray-900 dark:text-gray-100">
            <div className="flex items-start gap-2.5">
              <PersonInitials name={t.assignee?.fullName} className="mt-0.5" />
              <div className="min-w-0">
                <p className="font-medium">{t.title}</p>
                {t.decision && <p className="text-xs mt-0.5">From: {t.decision.title}</p>}
              </div>
            </div>
          </td>
          <td className="py-3 pr-6 text-xs whitespace-nowrap text-gray-900 dark:text-gray-100">{t.priority || "—"}</td>
          <td className={`py-3 pr-6 text-xs whitespace-nowrap ${t.isOverdue ? "text-red-600 dark:text-red-400 font-semibold" : "text-gray-900 dark:text-gray-100"}`}>
            {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "—"}{t.isOverdue && " (Overdue)"}
          </td>
          <td className="py-3"><StatusIcon kind="task" status={t.status} /></td>
        </tr>
      ))}
    </tbody>
    </table>
  );
  const completedTable = (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs font-semibold text-gray-900 dark:text-gray-100 uppercase border-b border-gray-200 dark:border-gray-800">
          <th className="pb-2 pr-4">Action</th>
          <th className="pb-2">Outcome</th>
        </tr>
      </thead>
      <tbody>
        {completed.map((t) => (
          <tr
            key={t.id}
            onClick={() => setActiveTask(t)}
            className="border-b border-gray-100 dark:border-gray-800/60 last:border-0 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/60"
          >
            <td className="py-3 pr-4 text-gray-900 dark:text-gray-100">
              <div className="flex items-center gap-2.5">
                <PersonInitials name={t.assignee?.fullName} />
                <span className="font-medium">{t.title}</span>
              </div>
            </td>
            <td className="py-3 text-gray-900 dark:text-gray-100 max-w-[18rem]"><p className="line-clamp-2 break-words">{t.outcome || "—"}</p></td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div className="w-full h-full overflow-auto overscroll-contain bg-gray-50 dark:bg-gray-950 p-4 sm:p-6 flex flex-col gap-4 sm:gap-6">
      {/* One row: search on the left, Add Action on the right, same height
          (same as the Decisions page). */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-900 dark:text-gray-100" />
          <input
            type="text"
            placeholder="Search actions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 rounded-lg pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="ml-auto flex-shrink-0 h-10 flex items-center gap-2 bg-brand-600 text-white text-sm font-medium rounded-lg px-4 hover:bg-brand-700 transition-colors"
        >
          <Plus className="w-4 h-4" /> <span className="hidden sm:inline">Add Action</span><span className="sm:hidden">Add</span>
        </button>
      </div>

      {!loading && filtered.length > 0 && (
        <div className="sm:hidden flex justify-end -my-2">
          <button
            type="button"
            onClick={() => setTableExpanded(true)}
            className="inline-flex items-center gap-1.5 min-h-11 px-2 text-xs font-semibold text-brand-600 dark:text-gold-400"
          >
            <Maximize2 className="w-4 h-4" /> Expand table
          </button>
        </div>
      )}

      {assigneeFilter && (
        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          Filtered by assignee: <span className="font-medium text-gray-900 dark:text-gray-100">{assigneeName || "…"}</span>
          <button onClick={() => setSearchParams({})} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-6 text-gray-400 dark:text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading actions...
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-gray-900 dark:text-gray-100 py-6 text-center">{search ? "No actions match your search." : "No actions found."}</p>
      ) : (
        <>
          {active.length > 0 && (
            <div className="bg-white dark:bg-gray-900 -mx-4 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5">
              <h2 className="text-sm sm:text-lg font-bold text-gray-900 dark:text-gray-100 mb-3 sm:mb-4">Active ({active.length})</h2>
                              {/* Phones: stacked rows (tap to open); the table from sm up. */}
              <ul className="sm:hidden flex flex-col divide-y divide-gray-100 dark:divide-gray-800">
                {active.map((t) => (
                  <li key={t.id}>
                    <button type="button" onClick={() => setActiveTask(t)} className="w-full text-left py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0 flex items-start gap-2.5">
                        <PersonInitials name={t.assignee?.fullName} className="mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100 break-words">{t.title}</p>
                          {t.decision && <p className="text-xs text-gray-900 dark:text-gray-100 break-words">From: {t.decision.title}</p>}
                          {t.priority && <p className="text-xs text-gray-900 dark:text-gray-100 mt-0.5">{t.priority} priority</p>}
                        </div>
                      </div>
                      <div className="flex-shrink-0 flex flex-col items-end gap-1">
                        <StatusIcon kind="task" status={t.status} />
                        {t.dueDate && (
                          <span className={`text-[0.6875rem] whitespace-nowrap ${t.isOverdue ? "text-red-600 dark:text-red-400 font-semibold" : "text-gray-900 dark:text-gray-100"}`}>
                            Due {new Date(t.dueDate).toLocaleDateString()}{t.isOverdue && " · Overdue"}
                          </span>
                        )}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
                <div className="hidden sm:block overflow-x-auto">
                  {activeTable}
              </div>
            </div>
          )}

          {completed.length > 0 && (
            <div className="bg-white dark:bg-gray-900 -mx-4 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5">
              <h2 className="text-sm sm:text-lg font-bold text-gray-900 dark:text-gray-100 mb-3 sm:mb-4">Completed ({completed.length})</h2>
              <ul className="sm:hidden flex flex-col divide-y divide-gray-100 dark:divide-gray-800">
                {completed.map((t) => (
                  <li key={t.id}>
                    <button type="button" onClick={() => setActiveTask(t)} className="w-full text-left py-3 flex items-start gap-2.5">
                      <PersonInitials name={t.assignee?.fullName} className="mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 break-words">{t.title}</p>
                        {t.outcome && <p className="text-xs text-gray-700 dark:text-gray-300 mt-0.5 break-words">Outcome: {t.outcome}</p>}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="hidden sm:block overflow-x-auto">
                {completedTable}
              </div>
            </div>
          )}
        </>
      )}

      {tableExpanded &&
        createPortal(
          <div role="dialog" aria-label="Actions table" className="fixed inset-0 z-[45] bg-white dark:bg-gray-950 flex flex-col">
            <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-gray-200 dark:border-gray-800">
              <p className="text-sm font-bold text-gray-900 dark:text-gray-100">Actions ({filtered.length})</p>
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
            <div className="flex-1 overflow-auto overscroll-contain px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col gap-6">
              {active.length > 0 && (
                <section className="min-w-[36rem]">
                  <h2 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-2">Active ({active.length})</h2>
                  {activeTable}
                </section>
              )}
              {completed.length > 0 && (
                <section className="min-w-[36rem]">
                  <h2 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-2">Completed ({completed.length})</h2>
                  {completedTable}
                </section>
              )}
            </div>
          </div>,
          document.body
        )}

      <AddActionModal open={modalOpen} onClose={() => setModalOpen(false)} onCreated={handleCreated} />
      <TaskDetailsModal task={activeTask} user={user} onClose={() => setActiveTask(null)} onStatusChanged={handleStatusChanged} />
    </div>
  );
}
