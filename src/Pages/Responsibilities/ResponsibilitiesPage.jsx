import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { User, Loader2, Plus, Maximize2, X } from "lucide-react";
import { createPortal } from "react-dom";
import api from "../../api";
import DepartmentAvatar from "./DepartmentAvatar";
import ResponsibilityDetailsModal from "./ResponsibilityDetailsModal";
import AddActionModal from "../Actions/AddActionModal";
import { TASKS_CACHE_KEY, fetchTasks } from "../../taskHelpers";
import useCachedResource from "../../useCachedResource";

// Responsibilities and Actions are two views of the same task data (confirmed
// with Precious 2026-09-21 -- see bms_system_open_concerns memory): this page
// groups tasks by assignee to answer "who is responsible for what," Actions
// shows the flat execution/status view of the same tasks. Same cache key as
// Actions -- navigating between them never re-fetches within a session.
export default function ResponsibilitiesPage() {
  const { data: tasks, setData: setTasks, loading } = useCachedResource(TASKS_CACHE_KEY, fetchTasks);
  const [detailsFor, setDetailsFor] = useState(null);
  const [tableExpanded, setTableExpanded] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [assignToId, setAssignToId] = useState("");

  const handleCreated = async (payload) => {
    const res = await api.post("/tasks/", payload);
    setTasks((prev) => [res.data, ...(prev || [])]);
  };

  const openAssign = (personId = "") => {
    setAssignToId(personId);
    setAssigning(true);
  };

  const people = useMemo(() => {
    const byPerson = new Map();
    for (const t of tasks || []) {
      const key = t.assignee?.id || "unassigned";
      if (!byPerson.has(key)) {
        byPerson.set(key, {
          id: key,
          name: t.assignee?.fullName || "Unassigned",
          role: t.assignee ? t.assignee.email : "No assignee set",
          tasks: [],
        });
      }
      byPerson.get(key).tasks.push(t);
    }
    return Array.from(byPerson.values()).map((p) => ({
      ...p,
      activeCount: p.tasks.filter((t) => t.status !== "COMPLETED").length,
      completedCount: p.tasks.filter((t) => t.status === "COMPLETED").length,
    }));
  }, [tasks]);

  // Shown in its card and, on phones, in the full-screen "Expand" view.
  const workloadTable = (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs font-semibold text-gray-900 dark:text-gray-100 uppercase border-b border-gray-200 dark:border-gray-800">
          <th className="pb-2 pr-4">Person</th>
          <th className="pb-2 pr-4">Active Tasks</th>
          <th className="pb-2">Completed</th>
        </tr>
      </thead>
      <tbody>
        {people.map((p, index) => (
          <tr key={p.id} className="border-b border-gray-50 dark:border-gray-800/60 last:border-0">
            <td className="py-3 pr-4">
              <div className="flex items-center gap-2">
                <DepartmentAvatar name={p.name} index={index} size="sm" />
                <span className="text-gray-900 dark:text-gray-100">{p.name}</span>
              </div>
            </td>
            <td className="py-3 pr-4 text-gray-900 dark:text-gray-100">{p.activeCount}</td>
            <td className="py-3 text-gray-900 dark:text-gray-100">{p.completedCount}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div className="w-full h-full overflow-auto overscroll-contain bg-gray-50 dark:bg-gray-950 p-4 sm:p-6 flex flex-col gap-4 sm:gap-6">
      <div className="flex justify-end">
        <button
          onClick={() => openAssign()}
          className="flex items-center gap-2 bg-brand-600 text-white text-sm font-medium rounded-lg px-4 py-2 hover:bg-brand-700 transition-colors"
        >
          <Plus className="w-4 h-4" /> Assign Task
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-6 text-gray-400 dark:text-gray-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading responsibilities...
        </div>
      ) : people.length === 0 ? (
        <p className="text-sm text-gray-400 dark:text-gray-500 py-6 text-center">No tasks assigned yet.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {people.map((p, index) => (
              <div key={p.id} className="bg-white dark:bg-gray-900 -mx-4 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5 flex flex-col">
                <div className="flex items-center gap-3">
                  <DepartmentAvatar name={p.name} index={index} />
                  <div className="min-w-0">
                    <p className="font-bold text-gray-900 dark:text-gray-100 truncate">{p.name}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{p.role}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100 dark:border-gray-800">
                  <div>
                    <p className="text-xs text-gray-400 dark:text-gray-500">Active Tasks</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{p.activeCount}</p>
                  </div>
                  <User className="w-5 h-5 text-gray-300 dark:text-gray-600" />
                </div>

                <div className="flex gap-4 mt-3">
                  <button
                    onClick={() => setDetailsFor(p)}
                    className="text-sm font-medium text-brand-600 dark:text-gold-400 hover:text-brand-700 dark:hover:text-gold-300"
                  >
                    View Details
                  </button>
                  {p.id !== "unassigned" && (
                    <>
                      <Link
                        to={`/actions?assignee=${encodeURIComponent(p.id)}`}
                        className="text-sm font-medium text-brand-600 dark:text-gold-400 hover:text-brand-700 dark:hover:text-gold-300"
                      >
                        View Actions
                      </Link>
                      <button
                        onClick={() => openAssign(p.id)}
                        className="text-sm font-medium text-brand-600 dark:text-gold-400 hover:text-brand-700 dark:hover:text-gold-300"
                      >
                        Assign Task
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-gray-900 -mx-4 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 mb-3 sm:mb-4">
              <h2 className="text-sm sm:text-lg font-bold text-gray-900 dark:text-gray-100">Workload Summary</h2>
              <button
                type="button"
                onClick={() => setTableExpanded(true)}
                className="sm:hidden inline-flex items-center gap-1.5 min-h-11 px-2 -mr-2 text-xs font-semibold text-brand-600 dark:text-gold-400"
              >
                <Maximize2 className="w-4 h-4" /> Expand table
              </button>
            </div>
            <div className="overflow-x-auto">
              {workloadTable}
            </div>
          </div>
        </>
      )}

      {tableExpanded &&
        createPortal(
          <div role="dialog" aria-label="Workload summary table" className="fixed inset-0 z-[45] bg-white dark:bg-gray-950 flex flex-col">
            <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-gray-200 dark:border-gray-800">
              <p className="text-sm font-bold text-gray-900 dark:text-gray-100">Workload Summary ({people.length})</p>
              <button
                type="button"
                onClick={() => setTableExpanded(false)}
                aria-label="Close table"
                className="w-11 h-11 rounded-lg flex items-center justify-center text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto overscroll-contain px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {workloadTable}
            </div>
          </div>,
          document.body
        )}

      <ResponsibilityDetailsModal person={detailsFor} index={people.findIndex((p) => p.id === detailsFor?.id)} onClose={() => setDetailsFor(null)} />
      <AddActionModal
        open={assigning}
        onClose={() => setAssigning(false)}
        onCreated={handleCreated}
        initialAssigneeId={assignToId}
      />
    </div>
  );
}
