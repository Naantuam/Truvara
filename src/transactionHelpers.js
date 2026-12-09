import api from "./api";
import { toDateInputValue } from "./dateHelpers";

export const TRANSACTIONS_CACHE_KEY = "transactions";
export const fetchTransactions = () =>
  api.get("/transactions/").then((res) => (Array.isArray(res.data) ? res.data : res.data?.results || []));

export const TRANSACTIONS_SUMMARY_CACHE_KEY = "transactions-summary";
export const fetchTransactionsSummary = () => api.get("/transactions/summary/").then((res) => res.data);
// Totals for a date range (both days included) -- the date filter on the
// Transactions page. from/to are "YYYY-MM-DD".
export const fetchTransactionsSummaryForRange = (from, to) =>
  api.get("/transactions/summary/", { params: { from, to } }).then((res) => res.data);

// Transaction categories: the preset list every company starts with plus
// the company's own (added in Settings). [{ name, type, preset, id? }].
// PRESET_CATEGORIES mirrors backend/src/services/categoryService.js -- it is
// only the fallback while the real list loads (or if loading it fails), the
// server always has the final say on what's allowed.
export const TRANSACTION_CATEGORIES_CACHE_KEY = "transaction-categories";
export const fetchTransactionCategories = () => api.get("/transactions/categories/").then((res) => res.data);
export const PRESET_CATEGORIES = {
  INCOME: ["Sales", "Services", "Loans & Capital", "Refunds", "Other Income"],
  EXPENSE: ["Salaries", "Rent", "Utilities", "Transport & Fuel", "Supplies", "Equipment", "Bank Charges", "Taxes", "Marketing", "Other Expense"],
};
export const PRESET_CATEGORY_LIST = Object.entries(PRESET_CATEGORIES).flatMap(([type, names]) => names.map((name) => ({ name, type, preset: true })));
export const categoriesForType = (list, type) => (list || PRESET_CATEGORY_LIST).filter((c) => c.type === type).map((c) => c.name);
// The listed entry for a name (case-insensitive), or undefined.
export const findCategory = (list, name) => {
  const key = String(name || "").trim().toLowerCase();
  return key ? (list || PRESET_CATEGORY_LIST).find((c) => c.name.toLowerCase() === key) : undefined;
};
// Filter key for transactions with no category, or one from before the list
// existed (or since removed from it).
export const UNLISTED_CATEGORY = "__unlisted";

// Tab-separated so a copied row pastes straight into real spreadsheet cells
// (the same format Excel/Sheets use internally for copy/paste) instead of
// one run-on string -- matches the actual workflow this is for: pulling a
// transaction back out to compare against or re-enter into a bank sheet.
export function transactionToClipboardText(t) {
  const signedAmount = (t.type === "EXPENSE" ? -1 : 1) * Number(t.amount || 0);
  return [toDateInputValue(t.occurredAt), t.category || "", t.narration || "", t.counterparty || "", t.type === "INCOME" ? "Credit" : "Debit", signedAmount].join("\t");
}

// Inverse of the above -- lets the page-level "Paste Transaction" button
// turn a clipboard copy of a row (whether it came from here, or from a
// spreadsheet column arranged the same way) back into a pre-filled draft.
// Returns null when the clipboard clearly isn't one of these rows, so the
// caller can tell the user to copy a transaction first instead of opening a
// garbled draft.
export function parseClipboardTransactionText(text) {
  if (!text) return null;
  const parts = text.trim().split("\t");
  if (parts.length < 6) return null;
  const [dateStr, category, narration, counterparty, typeLabel, amountStr] = parts;
  const occurredAt = new Date(dateStr);
  const amount = Math.abs(Number(amountStr));
  if (Number.isNaN(occurredAt.getTime()) || Number.isNaN(amount)) return null;
  return {
    occurredAt: dateStr,
    narration,
    counterparty,
    category,
    type: typeLabel.trim().toLowerCase() === "credit" ? "INCOME" : "EXPENSE",
    amount,
  };
}
