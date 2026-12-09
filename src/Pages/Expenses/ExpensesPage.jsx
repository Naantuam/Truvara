import { useState, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { TrendingUp, TrendingDown, Clock, Upload, Plus, ClipboardPaste, Loader2, Maximize2, X, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { createPortal } from "react-dom";
import api from "../../api";
import TransactionRow from "./TransactionRow";
import TransactionDetailsModal from "./TransactionDetailsModal";
import {
  TRANSACTIONS_CACHE_KEY,
  fetchTransactions,
  TRANSACTIONS_SUMMARY_CACHE_KEY,
  fetchTransactionsSummary,
  parseClipboardTransactionText,
  TRANSACTION_CATEGORIES_CACHE_KEY,
  fetchTransactionCategories,
  PRESET_CATEGORY_LIST,
  categoriesForType,
  findCategory,
  UNLISTED_CATEGORY,
} from "../../transactionHelpers";
import useCachedResource from "../../useCachedResource";
import { formatMoney, getCurrencyIcon } from "../../currencyHelpers";
import { groupByWhen } from "../../dateGroups";
import PersonInitials from "../../Reusable/PersonInitials";
import StatusIcon from "../../Reusable/StatusIcon";
import { presetRange, inRange, computeProgression, spanOfTransactions, rangeLabel } from "../../dateRange";
import FinanceChart from "../../Reusable/FinanceChart";
import FilterMenu from "../../Reusable/FilterMenu";
import DateRangeFilter from "../../Reusable/DateRangeFilter";

const TABS = ["All", "Manual", "From Actions"];

// The totals are filters on the table below them. Each one shows its
// figure for the rows the table is showing (tab, category, dates) and, when
// tapped, narrows the list to exactly the rows that make up that figure --
// so Credits/Debits list approved entries only, like the totals do.
const approvedLive = (t) => t.status === "APPROVED" && !t.isVoided;
const TYPE_FILTERS = [
  { key: "all", menuLabel: "Everything recorded", match: () => true },
  { key: "credits", menuLabel: "Approved credits", match: (t) => approvedLive(t) && t.type === "INCOME" },
  { key: "debits", menuLabel: "Approved debits", match: (t) => approvedLive(t) && t.type === "EXPENSE" },
  // Still waiting for approval -- not yet counted in any total.
  { key: "unapproved", menuLabel: "Unapproved", match: (t) => t.status === "PENDING_APPROVAL" },
];
const PAGE_SIZE = 50;
const isPhone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches;

export default function ExpensesPage() {
  const { user } = useOutletContext() || {};
  const currency = user?.company_currency || "NGN";
  const { data: transactions, setData: setTransactions, loading } = useCachedResource(TRANSACTIONS_CACHE_KEY, fetchTransactions);
  const { data: allTimeSummary, refresh: refreshAllTimeSummary } = useCachedResource(TRANSACTIONS_SUMMARY_CACHE_KEY, fetchTransactionsSummary);
  const [tab, setTab] = useState("All");
  const [category, setCategory] = useState("All");
  const [typeFilter, setTypeFilter] = useState("all");
  // Same filter as the dashboard; starts on this month ("All dates" is still in the list).
  const [dateRange, setDateRange] = useState(() => presetRange("month"));


  // Same chart as the dashboard, following the date filter (like the cards
  // above it); "All dates" spans from the first transaction to today.
  const { series: chartSeries } = useMemo(() => {
    const chartRange = dateRange.preset === "all" ? spanOfTransactions(transactions) : dateRange;
    return computeProgression(transactions, chartRange);
  }, [transactions, dateRange]);
  // The Balance at the top: all-time totals from the server.
  const refreshSummary = () => refreshAllTimeSummary();
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [addingNew, setAddingNew] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [savingRow, setSavingRow] = useState(false);
  // Set by clicking "Replicate" on an existing row -- opens the new-row form
  // pre-filled with that transaction's full details so a near-duplicate
  // entry (a repeat vendor charge, etc.) just needs a tweak and a save,
  // rather than retyping everything. Explicit per-row action, not a default
  // applied to every new row.
  const [replicateSource, setReplicateSource] = useState(null);
  // Bumped every time an Enter-to-advance save reopens a fresh blank row --
  // used as the row's React key so it remounts with genuinely blank state
  // instead of keeping whatever was just typed/replicated.
  const [newRowKey, setNewRowKey] = useState(0);
  const [tableExpanded, setTableExpanded] = useState(false);

  // Separate permissions on purpose: Manager/Team Member can create
  // transactions but not edit existing ones (Owner-only), per the seed
  // matrix -- gating "Add" on the edit permission would hide it from people
  // who are actually allowed to add transactions.
  const canCreateRows = user?.permissions?.includes("finance:transaction:create");
  const canEditRows = user?.permissions?.includes("finance:transaction:edit");

  // The category list (presets + the company's own, from Settings). Until it
  // loads -- or if it can't -- the presets stand in.
  const { data: categoryData } = useCachedResource(TRANSACTION_CATEGORIES_CACHE_KEY, fetchTransactionCategories);
  const categoryList = categoryData || PRESET_CATEGORY_LIST;
  const creditCategories = categoriesForType(categoryList, "INCOME");
  const debitCategories = categoriesForType(categoryList, "EXPENSE");
  // Any transaction with no category, or one not on the list (recorded
  // before the list existed, or since removed)? Then the filter offers them.
  const hasUnlisted = useMemo(
    () => (transactions || []).some((t) => !findCategory(categoryList, t.category)),
    [transactions, categoryList]
  );
  const UNLISTED_LABEL = "Uncategorized & older";

  const counterparties = useMemo(
    () => [...new Set((transactions || []).map((t) => t.counterparty).filter(Boolean))],
    [transactions]
  );

  // Rows for the tab, category and dates; the phone total filters narrow
  // these further.
  const shownRows = useMemo(() => {
    let l = transactions || [];
    if (tab === "Manual") l = l.filter((t) => !t.taskId);
    if (tab === "From Actions") l = l.filter((t) => t.taskId);
    if (category === UNLISTED_CATEGORY) l = l.filter((t) => !findCategory(categoryList, t.category));
    else if (category !== "All") l = l.filter((t) => findCategory(categoryList, t.category)?.name === category);
    if (dateRange.preset !== "all") l = l.filter((t) => inRange(t.occurredAt, dateRange));
    return l;
  }, [transactions, tab, category, dateRange, categoryList]);
  const filtered = useMemo(
    () => shownRows.filter(TYPE_FILTERS.find((f) => f.key === typeFilter).match),
    [shownRows, typeFilter]
  );
  const rowTotals = useMemo(() => {
    const sum = (type) => shownRows.filter((t) => approvedLive(t) && t.type === type).reduce((a, t) => a + Number(t.amount || 0), 0);
    const credits = sum("INCOME");
    const debits = sum("EXPENSE");
    return { all: shownRows.length, credits, debits, unapproved: shownRows.filter((t) => t.status === "PENDING_APPROVAL").length };
  }, [shownRows]);

  // Pages of PAGE_SIZE, newest first, like Gmail's "1–50 of 190 < >".
  // Changing any filter goes back to the first page.
  const [page, setPage] = useState(0);
  const changeFilter = (setter) => (value) => {
    setter(value);
    setPage(0);
  };
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageStart = safePage * PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  // Only posted entries are real money moved -- matches what the
  // server-computed summary cards above already count. Voided and rejected
  // transactions never reach the frontend at all (the API excludes them by
  // default, see transactionService.js listTransactions) -- they're never
  // deleted, just not shown, per Precious's request.
  const total = filtered
    .filter((t) => t.status === "APPROVED")
    .reduce((sum, t) => sum + Number(t.amount || 0) * (t.type === "EXPENSE" ? -1 : 1), 0);

  const handleCreateRow = async (payload, { advance } = {}) => {
    setSavingRow(true);
    try {
      const res = await api.post("/transactions/", payload);
      setTransactions((prev) => [res.data, ...(prev || [])]);
      refreshSummary();
      setReplicateSource(null);
      if (advance) {
        // Stay in "adding" mode and remount the row (fresh key) instead of
        // closing -- the Enter-to-advance loop for back-to-back entries.
        setNewRowKey((k) => k + 1);
      } else {
        setAddingNew(false);
      }
    } finally {
      setSavingRow(false);
    }
  };

  // The add/edit form is a table row, and phones show a list instead of the
  // table -- so on phones opening the form also opens the full-screen table.
  const showFormOnPhone = () => isPhone() && setTableExpanded(true);

  const handleReplicate = (transaction) => {
    showFormOnPhone();
    setEditingId(null);
    setReplicateSource(transaction);
    setAddingNew(true);
  };

  // A "Reverse" draft is just a Replicate whose type is flipped and whose
  // date defaults to the original's (reversals usually land the same day,
  // but that's only a starting guess -- she reconfirms it against the real
  // bank document before saving). No schema change/link to the original
  // transaction; the narration prefix is the only trace that it's a reversal.
  const handleReverse = (transaction) => {
    showFormOnPhone();
    setEditingId(null);
    setReplicateSource({
      occurredAt: transaction.occurredAt,
      narration: `Reversal: ${transaction.category || transaction.narration || "Transaction"}`,
      counterparty: transaction.counterparty,
      category: transaction.category,
      type: transaction.type === "INCOME" ? "EXPENSE" : "INCOME",
      amount: transaction.amount,
    });
    setAddingNew(true);
    setSelectedTransaction(null);
  };

  // Reads back whatever the clipboard icons put on the clipboard (a whole
  // row's tab-separated text) and opens a pre-filled draft from it, the
  // same way Replicate does -- the missing other half of "Copy transaction."
  const handlePasteTransaction = async () => {
    let text;
    try {
      text = await navigator.clipboard.readText();
    } catch {
      alert("Couldn't read the clipboard -- this browser may be blocking clipboard access on this page.");
      return;
    }
    const parsed = parseClipboardTransactionText(text);
    if (!parsed) {
      alert("Clipboard doesn't look like a copied transaction. Use the clipboard icon on a row (or on one of its fields) to copy one first.");
      return;
    }
    showFormOnPhone();
    setEditingId(null);
    setReplicateSource(parsed);
    setAddingNew(true);
  };

  const handleEditRow = async (id, payload) => {
    setSavingRow(true);
    try {
      const res = await api.patch(`/transactions/${id}/`, payload);
      setTransactions((prev) => (prev || []).map((t) => (t.id === id ? res.data : t)));
      refreshSummary();
      setEditingId(null);
    } finally {
      setSavingRow(false);
    }
  };

  const handleApprove = async (id) => {
    const res = await api.post(`/transactions/${id}/approve/`);
    setTransactions((prev) => (prev || []).map((t) => (t.id === id ? res.data : t)));
    setSelectedTransaction(res.data);
    refreshSummary();
  };

  // Rejected and voided transactions are both excluded from this list by the
  // API by default (not deleted, just hidden) -- drop them locally too
  // instead of updating in place, and close the modal since what it was
  // showing just disappeared.
  const removeFromList = (id) => {
    setTransactions((prev) => (prev || []).filter((t) => t.id !== id));
    setSelectedTransaction(null);
    refreshSummary();
  };

  const handleReject = async (id, reason) => {
    await api.post(`/transactions/${id}/reject/`, { reason });
    removeFromList(id);
  };

  const handleVoid = async (id, reason) => {
    await api.post(`/transactions/${id}/void/`, { reason });
    removeFromList(id);
  };

  const handleUploadReceipt = () => {
    alert("Receipt scanning isn't available yet — add the transaction details manually.");
    showFormOnPhone();
    setAddingNew(true);
  };

  const CurrencyIcon = getCurrencyIcon(currency);
  const cards = [
    { key: "all", label: "Transactions Recorded", value: rowTotals.all.toLocaleString(), icon: CurrencyIcon, color: "text-brand-600 dark:text-brand-400", bg: "bg-brand-50 dark:bg-brand-950" },
    { key: "credits", label: "Total Credits", value: formatMoney(rowTotals.credits, currency), icon: TrendingUp, color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-950" },
    { key: "debits", label: "Total Debits", value: formatMoney(rowTotals.debits, currency), icon: TrendingDown, color: "text-orange-600 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-950" },
    { key: "unapproved", label: "Unapproved", value: rowTotals.unapproved.toLocaleString(), icon: Clock, color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-950" },
  ];

  // The three-dots filter menu: one section per filter.
  const filterSections = [
    { title: "Show", value: typeFilter, onChange: changeFilter(setTypeFilter), options: TYPE_FILTERS.map((f) => ({ key: f.key, label: f.menuLabel })) },
    { title: "Source", value: tab, onChange: changeFilter(setTab), options: TABS.map((t) => ({ key: t, label: t === "All" ? "All sources" : t })) },
    // One category filter spread over three small groups (they share a value).
    { title: "Category", value: category, onChange: changeFilter(setCategory),
      options: [{ key: "All", label: "All categories" }, ...(hasUnlisted ? [{ key: UNLISTED_CATEGORY, label: UNLISTED_LABEL }] : [])] },
    { title: "Credit categories", value: category, onChange: changeFilter(setCategory), options: creditCategories.map((c) => ({ key: c, label: c })) },
    { title: "Debit categories", value: category, onChange: changeFilter(setCategory), options: debitCategories.map((c) => ({ key: c, label: c })) },
  ];
  // The menu's own filters (the date picker sits outside it, on the toolbar).
  const filtersActive = typeFilter !== "all" || tab !== "All" || category !== "All";
  const resetFilters = () => {
    setTypeFilter("all");
    setTab("All");
    setCategory("All");
    setPage(0);
  };
  const filterSummary = [
    typeFilter !== "all" && TYPE_FILTERS.find((f) => f.key === typeFilter).menuLabel,
    tab !== "All" && tab,
    category !== "All" && (category === UNLISTED_CATEGORY ? UNLISTED_LABEL : category),
  ].filter(Boolean).join(" · ");

  // The table, shown in its card and, on phones, in the full-screen "Expand"
  // view. Only one copy is on screen at a time (the inline one steps aside
  // while expanded), so adding/editing rows works the same in both.
  // "1–50 of 190 < >" -- on the toolbar and on the full-screen table.
  const pager = (
    <div className="flex items-center gap-0.5 flex-shrink-0">
      <p className="text-[0.6875rem] sm:text-xs text-gray-900 dark:text-gray-100 mr-1 whitespace-nowrap">
        {filtered.length === 0 ? "0 of 0" : `${pageStart + 1}–${pageStart + pageRows.length} of ${filtered.length.toLocaleString()}`}
      </p>
      <button
        type="button"
        onClick={() => setPage(safePage - 1)}
        disabled={safePage === 0}
        aria-label="Newer transactions"
        className="w-8 h-8 rounded-full flex items-center justify-center text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 disabled:hover:bg-transparent"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => setPage(safePage + 1)}
        disabled={safePage >= pageCount - 1}
        aria-label="Older transactions"
        className="w-8 h-8 rounded-full flex items-center justify-center text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 disabled:hover:bg-transparent"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );

  const transactionsTable = (
    <table className="w-full min-w-[48rem] text-sm">
      <thead>
        <tr className="text-left text-xs font-semibold text-gray-900 dark:text-gray-100 uppercase border-b border-gray-200 dark:border-gray-800">
          <th className="pb-2 pl-3 pr-4 sm:pl-0">Transaction</th>
          {/* The category filter lives in its own column heading: reads
              "CATEGORY" when showing all, or the chosen category. */}
          <th className="pb-2 pr-4">
            <label className="relative inline-flex items-center gap-1 cursor-pointer">
              <span className="sr-only">Filter by category</span>
              <select
                value={category}
                onChange={(e) => changeFilter(setCategory)(e.target.value)}
                className={`appearance-none bg-transparent pr-4 text-xs font-semibold uppercase cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500 rounded max-w-[9rem] truncate ${
                  category === "All" ? "text-gray-900 dark:text-gray-100" : "text-brand-600 dark:text-gold-400"
                }`}
              >
                <option value="All">Category</option>
                <optgroup label="Credits">
                  {creditCategories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </optgroup>
                <optgroup label="Debits">
                  {debitCategories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </optgroup>
                {hasUnlisted && <option value={UNLISTED_CATEGORY}>{UNLISTED_LABEL}</option>}
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 w-3.5 h-3.5" />
            </label>
          </th>
          <th className="pb-2 pr-4">Vendor/Source</th>
          <th className="pb-2 pr-4 w-px whitespace-nowrap">Type</th>
          <th className="pb-2 pr-4 w-px whitespace-nowrap">Amount</th>
          <th className="pb-2 pr-4 w-px whitespace-nowrap">Date</th>
          <th className="pb-2 pr-3 w-px"><span className="sr-only">Status</span></th>
          <th className="pb-2 pr-3 sm:pr-0 w-px"><span className="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        {addingNew && (
          <TransactionRow
            key={newRowKey}
            isNew
            categoryList={categoryList}
            currency={currency}
            saving={savingRow}
            onSave={handleCreateRow}
            onCancelEdit={() => { setAddingNew(false); setReplicateSource(null); }}
            sourceTransaction={replicateSource}
          />
        )}
        {filtered.length === 0 && !addingNew ? (
          <tr>
            <td colSpan={8} className="text-sm text-gray-900 dark:text-gray-500 py-6 text-center">
              No transactions found.
            </td>
          </tr>
        ) : (
          pageRows.map((t) => (
            <TransactionRow
              key={t.id}
              transaction={t}
              categoryList={categoryList}
              currency={currency}
              canEdit={canEditRows && t.status === "PENDING_APPROVAL"}
              canReplicate={canCreateRows}
              editing={editingId === t.id}
              saving={savingRow && editingId === t.id}
              onStartEdit={() => { setAddingNew(false); setEditingId(t.id); }}
              onCancelEdit={() => setEditingId(null)}
              onSave={(payload) => handleEditRow(t.id, payload)}
              onSelect={() => setSelectedTransaction(t)}
              onReplicate={() => handleReplicate(t)}
            />
          ))
        )}
      </tbody>
      {filtered.length > 0 && (
        <tfoot>
          <tr className="border-t border-gray-200 dark:border-gray-800 font-bold text-gray-900 dark:text-gray-100">
            <td className="pt-3 pl-3 sm:pl-0" colSpan={4}>Net (approved only)</td>
            <td className="pt-3 pr-3 sm:pr-0 whitespace-nowrap" colSpan={4}>{formatMoney(total, currency)}</td>
          </tr>
        </tfoot>
      )}
    </table>
  );

  return (
    <div className="w-full h-full overflow-auto overscroll-contain bg-gray-50 dark:bg-gray-950 p-3 sm:p-6 flex flex-col gap-4 sm:gap-6">
      {/* Top: what is in the system now (all approved credits minus debits,
          all dates), with the add buttons beside it. */}
      <div className="flex items-end justify-between gap-3 px-1 sm:px-0">
        <div className="min-w-0">
          <p className="text-[0.6875rem] sm:text-xs italic font-medium tracking-wide text-gold-700 dark:text-gold-400">Balance</p>
          <p
            className={`text-2xl sm:text-3xl font-extrabold leading-tight break-words ${
              Number(allTimeSummary?.net) < 0 ? "text-red-600 dark:text-red-400" : "text-gray-900 dark:text-gray-100"
            }`}
          >
            {allTimeSummary ? formatMoney(allTimeSummary.net, currency) : "—"}
          </p>
        </div>
        {canCreateRows && (
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={handleUploadReceipt}
              title="Upload receipt"
              aria-label="Upload receipt"
              className="h-8 sm:h-9 px-2 sm:px-3 inline-flex items-center gap-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs sm:text-sm font-medium text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <Upload className="w-4 h-4" /> <span className="hidden lg:inline">Upload Receipt</span>
            </button>
            <button
              type="button"
              onClick={handlePasteTransaction}
              title="Paste transaction"
              aria-label="Paste transaction"
              className="h-8 sm:h-9 px-2 sm:px-3 inline-flex items-center gap-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs sm:text-sm font-medium text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <ClipboardPaste className="w-4 h-4" /> <span className="hidden lg:inline">Paste Transaction</span>
            </button>
            <button
              type="button"
              onClick={() => { showFormOnPhone(); setEditingId(null); setReplicateSource(null); setAddingNew(true); }}
              title="Add transaction"
              className="h-8 sm:h-9 px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-lg bg-gold-500 hover:bg-gold-600 text-gray-900 text-xs sm:text-sm font-semibold"
            >
              <Plus className="w-4 h-4" /> <span className="hidden sm:inline">Add Transaction</span><span className="sm:hidden">Add</span>
            </button>
          </div>
        )}
      </div>

      {!loading && (
        <div className="bg-white dark:bg-gray-900 -mx-3 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5">
          <h2 className="text-sm sm:text-lg font-bold text-gray-900 dark:text-gray-100 mb-2 sm:mb-4">Credits &amp; Debits</h2>
          <FinanceChart
            series={chartSeries}
            currency={currency}
            title={`Credits & Debits · ${dateRange.preset === "all" ? "All dates" : rangeLabel(dateRange)}`}
          />
        </div>
      )}

      {/* The totals, right above the table they describe -- each one is also
          a filter: tap it to list just the rows behind that figure. They
          follow the table's filters (source, category, dates). */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
        {cards.map((card) => {
          const on = typeFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              aria-pressed={on}
              onClick={() => changeFilter(setTypeFilter)(card.key)}
              className={`min-w-0 text-left flex items-center gap-3 rounded-lg sm:rounded-xl border px-2.5 py-1.5 sm:p-4 transition-colors ${
                on
                  ? "bg-brand-500 border-brand-500"
                  : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 sm:shadow-sm hover:border-brand-500"
              }`}
            >
              <span className={`hidden sm:flex w-10 h-10 rounded-full items-center justify-center flex-shrink-0 ${card.bg}`}>
                <card.icon className={`w-5 h-5 ${card.color}`} />
              </span>
              <span className="min-w-0">
                <span className={`block text-xs sm:text-lg font-bold leading-tight truncate ${on ? "text-white" : "text-gray-900 dark:text-gray-100"}`}>{card.value}</span>
                <span className={`block text-[0.625rem] sm:text-xs italic font-medium tracking-wide mt-0.5 ${on ? "text-gold-200" : "text-gold-700 dark:text-gold-400"}`}>
                  {card.label}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm -mx-3 sm:mx-0 py-2 sm:p-5 sm:pt-3">
        {/* Gmail-style toolbar: every filter behind the three dots, what is
            applied in small text beside it, pages on the right. */}
        <div className="flex items-center justify-between gap-2 px-2 sm:px-0 mb-1 sm:mb-2">
          <div className="min-w-0 flex items-center gap-1">
            <FilterMenu
              label="Filter transactions"
              sections={filterSections}
              active={filtersActive}
              onReset={resetFilters}
            />
            {/* Dates sit on the toolbar itself, not behind the three dots. */}
            <DateRangeFilter compact allowAll align="left" value={dateRange} onChange={changeFilter(setDateRange)} />
            {filterSummary && (
              <p className="min-w-0 truncate text-[0.6875rem] sm:text-xs font-medium text-gray-900 dark:text-gray-100">· {filterSummary}</p>
            )}
          </div>
          {pager}
        </div>

        {/* Autocomplete for the inline vendor/source input: suggests names
            already in use so new entries stay consistent. (Categories are a
            fixed list -- a dropdown, not free text.) */}
        <datalist id="transaction-counterparties">
          {counterparties.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-6 text-gray-900 dark:text-gray-100">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading transactions...
          </div>
        ) : (
          <>
          {/* Phones: a list grouped under "Today", "Last week"... like the
              other pages; the full table is behind "Expand table". */}
          <div className="sm:hidden px-3">
            {pageRows.length === 0 ? (
              <p className="text-sm text-gray-900 dark:text-gray-100 py-6 text-center">No transactions found.</p>
            ) : (
              groupByWhen(pageRows, (t) => t.occurredAt).map((group) => (
                <section key={group.label}>
                  <h3 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-gold-700 dark:text-gold-400 pt-2 pb-1">{group.label}</h3>
                  <ul className="flex flex-col divide-y divide-gray-100 dark:divide-gray-800">
                    {group.items.map((t) => {
                      const isIncome = t.type === "INCOME";
                      return (
                        <li key={t.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedTransaction(t)}
                            className="w-full text-left py-2.5 flex items-start justify-between gap-3"
                          >
                            <span className="min-w-0 flex items-start gap-2.5">
                              <PersonInitials name={t.recordedBy?.fullName} className="mt-0.5" />
                              <span className="min-w-0">
                                <span className="block text-xs font-bold text-gray-900 dark:text-gray-100 break-words">{t.narration || t.category || "—"}</span>
                                <span className="block text-[0.6875rem] leading-snug text-gray-900 dark:text-gray-100 break-words">
                                  {[t.category || "Uncategorized", t.counterparty].filter(Boolean).join(" · ")}
                                </span>
                              </span>
                            </span>
                            <span className="flex-shrink-0 flex items-center gap-2">
                              <span className={`text-xs font-semibold whitespace-nowrap ${isIncome ? "text-green-600 dark:text-green-400" : "text-gray-900 dark:text-gray-100"}`}>
                                {isIncome ? "+" : "-"}{formatMoney(t.amount, t.currency || currency)}
                              </span>
                              <StatusIcon status={t.status} />
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setTableExpanded(true)}
                className="inline-flex items-center gap-1.5 min-h-11 px-2 text-xs font-semibold text-brand-600 dark:text-gold-400"
              >
                <Maximize2 className="w-4 h-4" /> Expand table
              </button>
            </div>
          </div>
          <div className="hidden sm:block overflow-x-auto">
            {/* Same style as the Decisions table. */}
            {!tableExpanded && transactionsTable}
          </div>
          </>
        )}
      </div>

      {tableExpanded &&
        createPortal(
          <div role="dialog" aria-label="Transactions table" className="fixed inset-0 z-[45] bg-white dark:bg-gray-950 flex flex-col">
            <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-gray-200 dark:border-gray-800">
              <p className="text-sm font-bold text-gray-900 dark:text-gray-100">Transactions</p>
              <div className="flex items-center gap-1">
              {pager}
              <button
                type="button"
                onClick={() => setTableExpanded(false)}
                aria-label="Close table"
                className="w-11 h-11 rounded-lg flex items-center justify-center text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
              </div>
            </div>
            {/* Scrolls both ways; turning the phone sideways shows the most. */}
            <div className="flex-1 overflow-auto overscroll-contain px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {transactionsTable}
            </div>
          </div>,
          document.body
        )}

      <TransactionDetailsModal
        transaction={selectedTransaction}
        user={user}
        currency={currency}
        onClose={() => setSelectedTransaction(null)}
        onApprove={handleApprove}
        onReject={handleReject}
        onVoid={handleVoid}
        onReverse={handleReverse}
      />
    </div>
  );
}
