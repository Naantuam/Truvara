import { useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { Loader2, Play, Clock, CheckCircle2, Share2, Printer, Check } from "lucide-react";
import StatusIcon from "../../Reusable/StatusIcon";
import { taskStatusLabel, canEditTaskClient } from "../../taskHelpers";

export default function TaskDetailsModal({ task, user, onClose, onStatusChanged }) {
  const [outcome, setOutcome] = useState("");
  const [pendingStatus, setPendingStatus] = useState(null);
  const [error, setError] = useState(null);
  const [shared, setShared] = useState(false); // Share fallback: "Copied" for 2s

  if (!task) return null;

  const canEdit = canEditTaskClient(task, user);
  const isTerminal = task.status === "COMPLETED";
  const submitting = pendingStatus !== null;

  const changeStatus = async (status, extra) => {
    setPendingStatus(status);
    setError(null);
    try {
      await onStatusChanged(task.id, status, extra);
      setOutcome("");
      if (status === "COMPLETED") onClose();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to update task.");
    } finally {
      setPendingStatus(null);
    }
  };

  const overdue = task.isOverdue && !isTerminal;
  const tagColour = overdue
    ? "bg-red-600 text-white"
    : task.status === "COMPLETED"
      ? "bg-green-600 text-white"
      : task.status === "IN_PROGRESS"
        ? "bg-blue-600 text-white"
        : task.status === "OVERDUE"
          ? "bg-red-600 text-white"
          : "bg-amber-500 text-white";
  const tagText = overdue ? "Overdue" : taskStatusLabel(task.status);
  const reference = `ACT-${String(task.id || "").replace(/-/g, "").slice(0, 6).toUpperCase()}`;
  const rows = [
    ["Assigned to", task.assignee?.fullName || "Unassigned"],
    ["Priority", task.priority || "—"],
    ["Due", task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "—"],
    task.decision && ["Linked decision", task.decision.title],
    task.creator && ["Created", `${task.creator.fullName} · ${new Date(task.createdAt).toLocaleDateString()}`],
    task.modifiedBy && ["Last edited", `${task.modifiedBy.fullName} · ${new Date(task.updatedAt).toLocaleString()}`],
    ["Reference", reference],
  ].filter(Boolean);
  const shareText = [
    user?.company_name ? `${user.company_name} -- Action record` : "Action record",
    task.title,
    `Status: ${tagText}`,
    ...rows.map(([label, value]) => `${label}: ${value}`),
    task.description ? `Description: ${task.description}` : null,
    task.outcome ? `Outcome: ${task.outcome}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  const handleShare = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Action record", text: shareText });
      else {
        await navigator.clipboard.writeText(shareText);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
      }
    } catch {
      // Share sheet dismissed.
    }
  };
  const smallBtn = "inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md text-xs font-semibold transition-colors disabled:opacity-50";
  const outlineBtn = `${smallBtn} border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800`;
  const rule = <div className="mx-6 sm:mx-10 border-t border-dashed border-gray-300 dark:border-gray-700" />;

  // Same receipt style as transactions and decisions: status tag clipped to
  // the top, logo and company, the action's title and due date, details as
  // receipt lines, a torn edge. Below the paper (never printed): the work
  // controls (Start / Move to Pending / outcome / Mark completed) and compact
  // Share, Print, Close.
  return (
    <Dialog open={Boolean(task)} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-black/40 print:hidden" aria-hidden="true" />
      <div className="fixed inset-0 flex items-end sm:items-center justify-center sm:p-6">
        <DialogPanel className="w-full sm:max-w-xl max-h-svh sm:max-h-[94svh] overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-t-2xl sm:rounded-2xl bg-gray-100 dark:bg-gray-950 shadow-2xl">
          <div className="print-receipt px-4 pt-5 sm:px-8 sm:pt-7">
            <div className="relative bg-white dark:bg-gray-900 rounded-t-xl shadow-sm">
              <span className={`absolute -top-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.625rem] font-bold uppercase tracking-wider whitespace-nowrap shadow ${tagColour}`}>
                <StatusIcon kind="task" status={overdue ? "OVERDUE" : task.status} className="w-3 h-3 text-white!" />
                {tagText}
              </span>

              <div className="px-6 sm:px-10 pt-6 pb-3 text-center">
                <img src="/assets/truvara-logo-horizontal-compact.png" alt="Truvara" className="h-7 w-auto mx-auto dark:hidden print:block" />
                <img src="/assets/truvara-logo-horizontal-compact-dark.png" alt="Truvara" className="h-7 w-auto mx-auto hidden dark:block print:hidden" />
                {user?.company_name && (
                  <p className="mt-2 text-[0.6875rem] font-semibold uppercase tracking-wider text-gray-900 dark:text-gray-100">{user.company_name}</p>
                )}
                <p className="text-[0.625rem] uppercase tracking-widest text-gold-700 dark:text-gold-400 mt-0.5">Action record</p>
              </div>

              {rule}

              <div className="px-6 sm:px-10 py-4 text-center">
                <DialogTitle className="text-lg sm:text-xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100 break-words">{task.title}</DialogTitle>
                {task.dueDate && (
                  <p className={`mt-1 text-xs font-semibold ${overdue ? "text-red-600 dark:text-red-400" : "text-gray-900 dark:text-gray-100"}`}>
                    Due {new Date(task.dueDate).toLocaleDateString()}
                    {overdue && " · Overdue"}
                  </p>
                )}
              </div>

              {rule}

              <dl className="px-6 sm:px-10 py-3">
                {rows.map(([label, value]) => (
                  <div key={label} className="flex items-start justify-between gap-6 py-1">
                    <dt className="text-[0.625rem] uppercase tracking-wider font-semibold text-gray-900 dark:text-gray-100 flex-shrink-0 pt-0.5">{label}</dt>
                    <dd className={`text-right text-xs text-gray-900 dark:text-gray-100 break-words min-w-0 ${label === "Reference" ? "font-mono" : ""}`}>{value}</dd>
                  </div>
                ))}
              </dl>

              {(task.description || (task.status === "COMPLETED" && task.outcome)) && (
                <>
                  {rule}
                  <div className="px-6 sm:px-10 py-4 flex flex-col gap-3">
                    {task.description && (
                      <div>
                        <p className="text-[0.625rem] uppercase tracking-wider font-semibold text-gray-900 dark:text-gray-100">Description</p>
                        <p className="text-xs text-gray-900 dark:text-gray-100 mt-1 break-words whitespace-pre-line">{task.description}</p>
                      </div>
                    )}
                    {task.status === "COMPLETED" && task.outcome && (
                      <div>
                        <p className="text-[0.625rem] uppercase tracking-wider font-semibold text-gray-900 dark:text-gray-100">Outcome</p>
                        <p className="text-xs text-gray-900 dark:text-gray-100 mt-1 break-words whitespace-pre-line">{task.outcome}</p>
                      </div>
                    )}
                  </div>
                </>
              )}

              {rule}
              <p className="px-6 py-3 text-center text-[0.625rem] text-gray-900 dark:text-gray-100">
                Recorded in Truvara · Printed {new Date().toLocaleString()}
              </p>
            </div>
            <div
              aria-hidden="true"
              className="h-3 text-white dark:text-gray-900"
              style={{
                background: "radial-gradient(circle at 0.625rem 100%, transparent 0.4rem, currentColor 0.45rem) repeat-x",
                backgroundSize: "1.25rem 0.75rem",
              }}
            />
          </div>

          {error && <p className="text-xs text-red-600 dark:text-red-400 mt-3 px-4 sm:px-8">{error}</p>}

          {/* Work controls: only for whoever may update this action. */}
          {canEdit && !isTerminal && (
            <div className="print:hidden mx-4 sm:mx-8 mt-4 p-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 flex flex-col gap-2">
              <label className="text-[0.6875rem] font-semibold text-gray-900 dark:text-gray-100">
                Outcome <span className="font-normal">(optional, on completion)</span>
                <textarea
                  rows={1}
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  placeholder="What was the result?"
                  className="mt-1 w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-md px-2.5 py-1.5 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                {task.status !== "IN_PROGRESS" && (
                  <button disabled={submitting} onClick={() => changeStatus("IN_PROGRESS")} className={outlineBtn}>
                    {pendingStatus === "IN_PROGRESS" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                    {pendingStatus === "IN_PROGRESS" ? "Starting..." : "Start"}
                  </button>
                )}
                {task.status !== "PENDING" && (
                  <button disabled={submitting} onClick={() => changeStatus("PENDING")} className={outlineBtn}>
                    {pendingStatus === "PENDING" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Clock className="w-3.5 h-3.5" />}
                    {pendingStatus === "PENDING" ? "Moving..." : "Move to Pending"}
                  </button>
                )}
                <button
                  disabled={submitting}
                  onClick={() => changeStatus("COMPLETED", outcome || undefined)}
                  className={`${smallBtn} bg-green-600 text-white hover:bg-green-700`}
                >
                  {pendingStatus === "COMPLETED" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  {pendingStatus === "COMPLETED" ? "Saving..." : "Mark completed"}
                </button>
              </div>
            </div>
          )}

          <div className="print:hidden flex flex-wrap items-center gap-2 px-4 sm:px-8 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-6">
            <button onClick={handleShare} className={outlineBtn}>
              {shared ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Share2 className="w-3.5 h-3.5" />} {shared ? "Copied" : "Share"}
            </button>
            <button onClick={() => window.print()} className={outlineBtn}>
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
            <button onClick={onClose} className={`${smallBtn} ml-auto bg-brand-600 text-white hover:bg-brand-700`}>
              Close
            </button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
