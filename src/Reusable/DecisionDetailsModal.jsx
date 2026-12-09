import { useState } from "react";
import { CheckCircle2, XCircle, Loader2, Pencil, Share2, Printer, Check } from "lucide-react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import StatusIcon from "./StatusIcon";
import { decisionStatusLabel } from "../decisionHelpers";
import { formatMoney, getCurrencySymbol } from "../currencyHelpers";
import useCachedResource from "../useCachedResource";
import { COMPANY_MEMBERS_CACHE_KEY, fetchCompanyMembers } from "../companyHelpers";

// onApprove / onRequestReject (optional): when given, a decision waiting for
// approval shows Approve and Reject right here, for anyone allowed to approve
// it -- same rule as the backend: approve permission, and never your own.
export default function DecisionDetailsModal({ decision, user, onClose, onUpdated, onSetCoAuthor, onApprove, onRequestReject, currency = "NGN" }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [approving, setApproving] = useState(false);
  const [shared, setShared] = useState(false); // Share fallback: "Copied" for 2s

  const { data: members } = useCachedResource(COMPANY_MEMBERS_CACHE_KEY, fetchCompanyMembers);

  if (!decision) return null;
  const d = decision;

  // Only the creator (or Owner) can touch this decision at all -- same rule
  // the backend enforces. Content fields are draft-only; the co-author field
  // is allowed regardless of status (see setDecisionCoAuthor on the backend).
  const isOwnerOrCreator = user && (d.creatorId === user.id || user.role === "Owner");
  const canEditContent = isOwnerOrCreator && user?.permissions?.includes("governance:decision:edit") && d.status === "DRAFT";
  const canSetCoAuthor = isOwnerOrCreator && user?.permissions?.includes("governance:decision:edit");
  const canDecide =
    Boolean(onApprove && onRequestReject) &&
    d.status === "PENDING_APPROVAL" &&
    user?.permissions?.includes("governance:decision:approve") &&
    d.creatorId !== user?.id;

  const handleApprove = async () => {
    setError(null);
    setApproving(true);
    try {
      await onApprove(d.id);
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to approve decision.");
    } finally {
      setApproving(false);
    }
  };

  const tagColour =
    d.status === "APPROVED" || d.status === "COMPLETED"
      ? "bg-green-600 text-white"
      : d.status === "REJECTED"
        ? "bg-red-600 text-white"
        : d.status === "DRAFT"
          ? "bg-gray-700 text-white"
          : d.status === "EXECUTING"
            ? "bg-blue-600 text-white"
            : "bg-amber-500 text-white";
  const reference = `DEC-${String(d.id || "").replace(/-/g, "").slice(0, 6).toUpperCase()}`;
  const receiptRows = [
    ["Submitted by", d.creator?.fullName || "Unknown"],
    ["Date", new Date(d.createdAt).toLocaleDateString()],
    d.coAuthor && ["Co-author", d.coAuthor.fullName],
    d.modifiedBy && ["Last edited", `${d.modifiedBy.fullName} · ${new Date(d.updatedAt).toLocaleString()}`],
    ["Reference", reference],
  ].filter(Boolean);
  const shareText = [
    user?.company_name ? `${user.company_name} -- Decision record` : "Decision record",
    d.title,
    `Estimated cost: ${formatMoney(d.expectedAmount, currency)} (${decisionStatusLabel(d.status)})`,
    ...receiptRows.map(([label, value]) => `${label}: ${value}`),
    d.description ? `Justification: ${d.description}` : null,
    d.proposedAction ? `Proposed action: ${d.proposedAction}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  const handleShare = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Decision record", text: shareText });
      else {
        await navigator.clipboard.writeText(shareText);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
      }
    } catch {
      // Share sheet dismissed.
    }
  };
  const smallBtn = "inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md text-xs font-semibold transition-colors";
  const outlineBtn = `${smallBtn} border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800`;

  const startEdit = () => {
    setForm({
      title: d.title || "",
      description: d.description || "",
      proposedAction: d.proposedAction || "",
      expectedAmount: d.expectedAmount ?? "",
      coAuthorId: d.coAuthorId || "",
    });
    setError(null);
    setEditing(true);
  };

  const handleClose = () => {
    setEditing(false);
    setForm(null);
    setError(null);
    onClose();
  };

  const handleChange = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (canEditContent) {
        await onUpdated(d.id, {
          title: form.title,
          description: form.description || undefined,
          proposedAction: form.proposedAction || undefined,
          expectedAmount: form.expectedAmount === "" ? undefined : Number(form.expectedAmount),
        });
      }
      if (canSetCoAuthor && (form.coAuthorId || "") !== (d.coAuthorId || "")) {
        await onSetCoAuthor(d.id, form.coAuthorId || null);
      }
      setEditing(false);
      setForm(null);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to save changes.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={Boolean(decision)} onClose={handleClose} className="relative z-50">
      <div className="fixed inset-0 bg-black/40 print:hidden" aria-hidden="true" />
      <div className={`fixed inset-0 flex justify-center ${editing ? "items-center p-4" : "items-end sm:items-center sm:p-6"}`}>
        <DialogPanel
          className={
            editing
              ? "w-full max-w-md bg-white dark:bg-gray-900 rounded-xl shadow-xl p-6"
              : "w-full sm:max-w-xl max-h-svh sm:max-h-[94svh] overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-t-2xl sm:rounded-2xl bg-gray-100 dark:bg-gray-950 shadow-2xl"
          }
        >
          {editing ? (
            <>
              <DialogTitle className="text-lg font-bold text-gray-900 dark:text-gray-100">Edit Decision</DialogTitle>

              <form onSubmit={handleSave} className="mt-4 flex flex-col gap-4">
                {canEditContent && (
                  <>
                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Title</label>
                      <input
                        type="text"
                        required
                        value={form.title}
                        onChange={handleChange("title")}
                        className="mt-1 w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Justification</label>
                      <textarea
                        rows={3}
                        value={form.description}
                        onChange={handleChange("description")}
                        className="mt-1 w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Proposed Action</label>
                      <textarea
                        rows={2}
                        value={form.proposedAction}
                        onChange={handleChange("proposedAction")}
                        className="mt-1 w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Estimated Cost ({getCurrencySymbol(currency)})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.expectedAmount}
                        onChange={handleChange("expectedAmount")}
                        className="mt-1 w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                  </>
                )}

                {canSetCoAuthor && (
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Co-Author <span className="text-gray-400 font-normal">(real-world credit, e.g. when entering this on someone else's behalf)</span>
                    </label>
                    <select
                      value={form.coAuthorId}
                      onChange={handleChange("coAuthorId")}
                      className="mt-1 w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="">None</option>
                      {(members || []).map((m) => (
                        <option key={m.id} value={m.id}>{m.fullName}</option>
                      ))}
                    </select>
                  </div>
                )}

                {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => { setEditing(false); setForm(null); setError(null); }}
                    className="flex-1 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium rounded-lg py-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 bg-brand-600 text-white text-sm font-medium rounded-lg py-2 hover:bg-brand-700 transition-colors disabled:opacity-50"
                  >
                    {submitting ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
              {/* Same receipt style as a transaction: status tag clipped to
                  the top, logo and company, the estimated cost large, details
                  as receipt lines, a torn edge, compact buttons with Share
                  and Print (print shows only this paper). */}
              <div className="print-receipt px-4 pt-6 sm:px-8 sm:pt-8">
                <div className="relative bg-white dark:bg-gray-900 rounded-t-xl shadow-sm">
                  <span className={`absolute -top-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.625rem] font-bold uppercase tracking-wider whitespace-nowrap shadow ${tagColour}`}>
                    <StatusIcon status={d.status} className="w-3 h-3 text-white!" />
                    {decisionStatusLabel(d.status)}
                  </span>

                  <div className="px-6 sm:px-10 pt-7 pb-4 text-center">
                    <img src="/assets/truvara-logo-horizontal-compact.png" alt="Truvara" className="h-7 w-auto mx-auto dark:hidden print:block" />
                    <img src="/assets/truvara-logo-horizontal-compact-dark.png" alt="Truvara" className="h-7 w-auto mx-auto hidden dark:block print:hidden" />
                    {user?.company_name && (
                      <p className="mt-2 text-[0.6875rem] font-semibold uppercase tracking-wider text-gray-900 dark:text-gray-100">{user.company_name}</p>
                    )}
                    <p className="text-[0.625rem] uppercase tracking-widest text-gold-700 dark:text-gold-400 mt-0.5">Decision record</p>
                  </div>

                  <div className="mx-6 sm:mx-10 border-t border-dashed border-gray-300 dark:border-gray-700" />

                  <div className="px-6 sm:px-10 py-5 text-center">
                    <DialogTitle className="text-xs font-semibold text-gray-900 dark:text-gray-100 break-words">{d.title}</DialogTitle>
                    <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
                      {formatMoney(d.expectedAmount, currency)}
                    </p>
                    <p className="mt-1 text-[0.625rem] uppercase tracking-wider text-gray-900 dark:text-gray-100">Estimated cost</p>
                    {d.status === "APPROVED" && d.approver && (
                      <p className="text-[0.6875rem] text-green-700 dark:text-green-400 mt-2">Approved by {d.approver.fullName}</p>
                    )}
                    {d.status === "REJECTED" && d.rejectionReason && (
                      <p className="text-[0.6875rem] text-red-600 dark:text-red-400 mt-2 break-words">Rejected: {d.rejectionReason}</p>
                    )}
                  </div>

                  <div className="mx-6 sm:mx-10 border-t border-dashed border-gray-300 dark:border-gray-700" />

                  <dl className="px-6 sm:px-10 py-4">
                    {receiptRows.map(([label, value]) => (
                      <div key={label} className="flex items-start justify-between gap-6 py-1.5">
                        <dt className="text-[0.625rem] uppercase tracking-wider font-semibold text-gray-900 dark:text-gray-100 flex-shrink-0 pt-0.5">{label}</dt>
                        <dd className={`text-right text-xs text-gray-900 dark:text-gray-100 break-words min-w-0 ${label === "Reference" ? "font-mono" : ""}`}>{value}</dd>
                      </div>
                    ))}
                  </dl>

                  {(d.description || d.proposedAction) && (
                    <>
                      <div className="mx-6 sm:mx-10 border-t border-dashed border-gray-300 dark:border-gray-700" />
                      <div className="px-6 sm:px-10 py-4 flex flex-col gap-3">
                        {d.description && (
                          <div>
                            <p className="text-[0.625rem] uppercase tracking-wider font-semibold text-gray-900 dark:text-gray-100">Justification</p>
                            <p className="text-xs text-gray-900 dark:text-gray-100 mt-1 break-words whitespace-pre-line">{d.description}</p>
                          </div>
                        )}
                        {d.proposedAction && (
                          <div>
                            <p className="text-[0.625rem] uppercase tracking-wider font-semibold text-gray-900 dark:text-gray-100">Proposed action</p>
                            <p className="text-xs text-gray-900 dark:text-gray-100 mt-1 break-words whitespace-pre-line">{d.proposedAction}</p>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  <div className="mx-6 sm:mx-10 border-t border-dashed border-gray-300 dark:border-gray-700" />
                  <p className="px-6 py-4 text-center text-[0.625rem] text-gray-900 dark:text-gray-100">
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

              <div className="print:hidden flex flex-wrap items-center gap-2 px-4 sm:px-8 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-6">
                {canDecide && (
                  <>
                    <button onClick={handleApprove} disabled={approving} className={`${smallBtn} bg-green-600 text-white hover:bg-green-700 disabled:opacity-50`}>
                      {approving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      {approving ? "Approving..." : "Approve"}
                    </button>
                    <button onClick={() => onRequestReject(d)} disabled={approving} className={`${smallBtn} border border-red-300 dark:border-red-800 bg-white dark:bg-gray-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 disabled:opacity-50`}>
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </>
                )}
                {(canEditContent || canSetCoAuthor) && (
                  <button onClick={startEdit} className={outlineBtn}>
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                )}
                <button onClick={handleShare} className={outlineBtn}>
                  {shared ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Share2 className="w-3.5 h-3.5" />} {shared ? "Copied" : "Share"}
                </button>
                <button onClick={() => window.print()} className={outlineBtn}>
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button onClick={handleClose} className={`${smallBtn} ml-auto bg-brand-600 text-white hover:bg-brand-700`}>
                  Close
                </button>
              </div>
            </>
          )}
        </DialogPanel>
      </div>
    </Dialog>
  );
}
