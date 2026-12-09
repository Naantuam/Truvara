import { useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { Undo2, CheckCircle2, XCircle, Clock, Ban, Share2, Printer, Check } from "lucide-react";
import ConfirmDialog from "../../Reusable/ConfirmDialog";
import TransactionReasonModal from "./TransactionReasonModal";
import { formatMoney } from "../../currencyHelpers";
import { formatDateOnly } from "../../dateHelpers";

// Pure view + approve/reject/void/reverse -- editing a pending transaction's
// content happens inline in the Expenses table itself (not here), since a
// table full of bank-statement-style rows is much faster to work through
// inline than one overlay per row. "Reverse" lives here instead of as
// another icon in the table row, to keep the row actions down to three
// (Edit/Copy/Replicate) and the table itself clean.
export default function TransactionDetailsModal({ transaction, user, currency, onClose, onApprove, onReject, onVoid, onReverse }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [approving, setApproving] = useState(false);
  const [reasonAction, setReasonAction] = useState(null); // "reject" | "void" | null
  const [shared, setShared] = useState(false); // Share fallback: "Copied" for 2s

  if (!transaction) return null;

  const t = transaction;
  // Maker-checker, mirrored client-side only to hide buttons that would 403
  // anyway -- the server (canApproveTransaction) is the real enforcement.
  const canApprove =
    user?.permissions?.includes("finance:transaction:approve") &&
    (user?.role === "Owner" || t.recordedById !== user?.id);
  const canReplicate = user?.permissions?.includes("finance:transaction:create");

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const handleApprove = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await onApprove(t.id);
      setApproving(false);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to approve.");
      setApproving(false);
    } finally {
      setSubmitting(false);
    }
  };

  const isIncome = t.type === "INCOME";
  const statusWord = t.isVoided
    ? "Voided"
    : t.status === "PENDING_APPROVAL"
      ? "Pending approval"
      : t.status === "REJECTED"
        ? "Rejected"
        : "Approved";
  // Short, readable reference from the transaction id, e.g. "TRX-3F9A1C".
  const reference = `TRX-${String(t.id || "").replace(/-/g, "").slice(0, 6).toUpperCase()}`;
  const rows = [
    ["Date", formatDateOnly(t.occurredAt)],
    ["Category", t.category || "Uncategorized"],
    [isIncome ? "Source" : "Vendor / Payee", t.counterparty || "—"],
    ["Recorded by", t.recordedBy?.fullName || "—"],
    t.decision && ["Linked decision", t.decision.title],
    t.task && ["Linked action", t.task.title],
    t.modifiedBy && ["Last edited", `${t.modifiedBy.fullName} · ${new Date(t.updatedAt).toLocaleString()}`],
    ["Reference", reference],
  ].filter(Boolean);

  const shareText = [
    user?.company_name ? `${user.company_name} -- Transaction receipt` : "Transaction receipt",
    t.narration || "Transaction",
    `${isIncome ? "+" : "-"}${formatMoney(t.amount, t.currency || currency)} (${isIncome ? "Credit" : "Debit"}, ${statusWord})`,
    ...rows.map(([label, value]) => `${label}: ${value}`),
  ].join("\n");
  const handleShare = async () => {
    try {
      // The phone's own share sheet where available (needs https); otherwise
      // the receipt is copied as text, ready to paste into a chat or email.
      if (navigator.share) await navigator.share({ title: "Transaction receipt", text: shareText });
      else {
        await navigator.clipboard.writeText(shareText);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
      }
    } catch {
      // Share sheet dismissed -- nothing to do.
    }
  };
  // Prints only the receipt (see .print-receipt in App.css); "Save as PDF" in
  // the print dialog gives a file to send.
  const handlePrint = () => window.print();

  const statusTag = t.isVoided
    ? "bg-gray-700 text-white"
    : t.status === "PENDING_APPROVAL"
      ? "bg-amber-500 text-white"
      : t.status === "REJECTED"
        ? "bg-red-600 text-white"
        : "bg-green-600 text-white";
  const small = "inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md text-xs font-semibold transition-colors";
  const outline = `${small} border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800`;

  // A receipt: logo and company at the top, the amount in the middle, the
  // details as receipt lines between dashed rules, a torn bottom edge, and a
  // small status tag clipped to the top of the paper. Wide on desktop
  // (max-w-xl), full width on phones; compact buttons in one row underneath,
  // including Share and Print (print shows only the receipt).
  return (
    <Dialog open={Boolean(transaction)} onClose={handleClose} className="relative z-50">
      <div className="fixed inset-0 bg-black/40 print:hidden" aria-hidden="true" />
      <div className="fixed inset-0 flex items-end sm:items-center justify-center sm:p-6">
        <DialogPanel className="w-full sm:max-w-xl max-h-svh sm:max-h-[94svh] overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-t-2xl sm:rounded-2xl bg-gray-100 dark:bg-gray-950 shadow-2xl">
          <div className="print-receipt px-4 pt-6 sm:px-8 sm:pt-8">
            <div className="relative bg-white dark:bg-gray-900 rounded-t-xl shadow-sm">
              {/* Status tag clipped to the top edge of the paper */}
              <span className={`absolute -top-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.625rem] font-bold uppercase tracking-wider shadow ${statusTag}`}>
                {t.isVoided ? <XCircle className="w-3 h-3" /> : t.status === "PENDING_APPROVAL" ? <Clock className="w-3 h-3" /> : t.status === "REJECTED" ? <XCircle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                {statusWord}
              </span>

              <div className="px-6 sm:px-10 pt-7 pb-4 text-center">
                <img src="/assets/truvara-logo-horizontal-compact.png" alt="Truvara" className="h-7 w-auto mx-auto dark:hidden print:block" />
                <img src="/assets/truvara-logo-horizontal-compact-dark.png" alt="Truvara" className="h-7 w-auto mx-auto hidden dark:block print:hidden" />
                {user?.company_name && (
                  <p className="mt-2 text-[0.6875rem] font-semibold uppercase tracking-wider text-gray-900 dark:text-gray-100">{user.company_name}</p>
                )}
                <p className="text-[0.625rem] uppercase tracking-widest text-gold-700 dark:text-gold-400 mt-0.5">Transaction receipt</p>
              </div>

              <div className="mx-6 sm:mx-10 border-t border-dashed border-gray-300 dark:border-gray-700" />

              <div className="px-6 sm:px-10 py-5 text-center">
                <DialogTitle className="text-xs font-semibold text-gray-900 dark:text-gray-100 break-words">{t.narration || "Transaction"}</DialogTitle>
                <p className={`mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight ${isIncome ? "text-green-600 dark:text-green-400" : "text-gray-900 dark:text-gray-100"}`}>
                  {isIncome ? "+" : "-"}
                  {formatMoney(t.amount, t.currency || currency)}
                </p>
                <span
                  className={`mt-2 inline-block text-[0.625rem] font-semibold px-2 py-0.5 rounded-full ${
                    isIncome
                      ? "bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-400"
                      : "bg-orange-50 dark:bg-orange-950 text-orange-700 dark:text-orange-400"
                  }`}
                >
                  {isIncome ? "Credit" : "Debit"}
                </span>
                {t.status === "REJECTED" && t.rejectionReason && (
                  <p className="text-[0.6875rem] text-red-600 dark:text-red-400 mt-2 break-words">Rejected: {t.rejectionReason}</p>
                )}
                {t.isVoided && (
                  <p className="text-[0.6875rem] text-gray-900 dark:text-gray-100 mt-2 break-words">
                    Voided by {t.voidedBy?.fullName || "—"} · {new Date(t.voidedAt).toLocaleString()} — {t.voidReason}
                  </p>
                )}
              </div>

              <div className="mx-6 sm:mx-10 border-t border-dashed border-gray-300 dark:border-gray-700" />

              <dl className="px-6 sm:px-10 py-4">
                {rows.map(([label, value]) => (
                  <div key={label} className="flex items-start justify-between gap-6 py-1.5">
                    <dt className="text-[0.625rem] uppercase tracking-wider font-semibold text-gray-900 dark:text-gray-100 flex-shrink-0 pt-0.5">{label}</dt>
                    <dd className={`text-right text-xs text-gray-900 dark:text-gray-100 break-words min-w-0 ${label === "Reference" ? "font-mono" : ""}`}>{value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mx-6 sm:mx-10 border-t border-dashed border-gray-300 dark:border-gray-700" />
              <p className="px-6 py-4 text-center text-[0.625rem] text-gray-900 dark:text-gray-100">
                Recorded in Truvara · Printed {new Date().toLocaleString()}
              </p>
            </div>
            {/* Torn edge: half-circles cut out of the bottom of the paper. */}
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

          {/* Compact actions in one row (wrapping on narrow phones). */}
          <div className="print:hidden flex flex-wrap items-center gap-2 px-4 sm:px-8 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-6">
            {t.status === "PENDING_APPROVAL" && canApprove && (
              <>
                <button onClick={() => setApproving(true)} className={`${small} bg-green-600 text-white hover:bg-green-700`}>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                </button>
                <button onClick={() => setReasonAction("reject")} className={`${small} border border-red-300 dark:border-red-800 bg-white dark:bg-gray-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950`}>
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
              </>
            )}
            {t.status === "APPROVED" && !t.isVoided && canApprove && (
              <button onClick={() => setReasonAction("void")} className={outline}>
                <Ban className="w-3.5 h-3.5" /> Void
              </button>
            )}
            {!t.isVoided && canReplicate && (
              <button onClick={() => onReverse(t)} className={outline}>
                <Undo2 className="w-3.5 h-3.5" /> Reverse
              </button>
            )}
            <button onClick={handleShare} className={outline}>
              {shared ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Share2 className="w-3.5 h-3.5" />} {shared ? "Copied" : "Share"}
            </button>
            <button onClick={handlePrint} className={outline}>
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
            <button onClick={handleClose} className={`${small} ml-auto bg-brand-600 text-white hover:bg-brand-700`}>
              Close
            </button>
          </div>
        </DialogPanel>
      </div>

      <ConfirmDialog
        open={approving}
        destructive={false}
        title="Approve this transaction?"
        message="Once approved, it counts toward totals and can only be retracted by voiding it, never edited or deleted."
        confirmLabel="Yes, approve it"
        submitting={submitting}
        onConfirm={handleApprove}
        onCancel={() => setApproving(false)}
      />

      <TransactionReasonModal
        open={reasonAction === "reject"}
        title="Reject Transaction"
        confirmLabel="Reject"
        onClose={() => setReasonAction(null)}
        onConfirm={(reason) => onReject(t.id, reason)}
      />

      <TransactionReasonModal
        open={reasonAction === "void"}
        title="Void Transaction"
        confirmLabel="Void"
        onClose={() => setReasonAction(null)}
        onConfirm={(reason) => onVoid(t.id, reason)}
      />
    </Dialog>
  );
}
