import { createElement } from "react";
import { CheckCircle2, XCircle, Clock, PencilLine, PlayCircle, CheckCheck, AlertCircle } from "lucide-react";
import { decisionStatusLabel } from "../decisionHelpers";
import { taskStatusLabel } from "../taskHelpers";

// A status as one sign instead of a word badge, used in every table/list:
// green tick = approved, red cross = rejected, amber clock = waiting, etc.
// The word stays available as a tooltip and for screen readers.
const ICONS = {
  decision: {
    APPROVED: [CheckCircle2, "text-green-600 dark:text-green-400"],
    REJECTED: [XCircle, "text-red-600 dark:text-red-400"],
    PENDING_APPROVAL: [Clock, "text-amber-500 dark:text-amber-400"],
    SUBMITTED: [Clock, "text-amber-500 dark:text-amber-400"],
    DRAFT: [PencilLine, "text-gray-500 dark:text-gray-400"],
    EXECUTING: [PlayCircle, "text-blue-600 dark:text-blue-400"],
    COMPLETED: [CheckCheck, "text-brand-600 dark:text-brand-300"],
  },
  task: {
    PENDING: [Clock, "text-amber-500 dark:text-amber-400"],
    IN_PROGRESS: [PlayCircle, "text-blue-600 dark:text-blue-400"],
    OVERDUE: [AlertCircle, "text-red-600 dark:text-red-400"],
    COMPLETED: [CheckCircle2, "text-green-600 dark:text-green-400"],
  },
};
const LABELS = { decision: decisionStatusLabel, task: taskStatusLabel };

export default function StatusIcon({ status, kind = "decision", className = "w-5 h-5" }) {
  const label = LABELS[kind](status);
  const [icon, color] = ICONS[kind][status] || [Clock, "text-gray-500"];
  return (
    <span title={label} className="inline-flex items-center justify-center flex-shrink-0">
      {createElement(icon, { className: `${className} ${color}`, "aria-hidden": true })}
      <span className="sr-only">{label}</span>
    </span>
  );
}
