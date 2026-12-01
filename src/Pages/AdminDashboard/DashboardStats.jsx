import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { TrendingUp, TrendingDown } from "lucide-react";
import StatCard from "./StatCard";
import useCachedResource from "../../useCachedResource";
import { TRANSACTIONS_CACHE_KEY, fetchTransactions } from "../../transactionHelpers";
import { presetRange, computeProgression, rangeLabel } from "../../dateRange";
import FinanceChart from "../../Reusable/FinanceChart";
import DateRangeFilter from "../../Reusable/DateRangeFilter";
import { formatMoney } from "../../currencyHelpers";

// Replaces the old open-decisions/pending-approvals/etc. count cards (2026-09-29
// product decision) -- Recent Decisions and Pending Approvals below already
// cover that ground as real lists, so this section is finance-focused instead:
// income/expense progression over a selectable period.
export default function DashboardStats() {
  const { user } = useOutletContext() || {};
  const currency = user?.company_currency || "NGN";
  // This month by default; the filter offers this week/month/year or a
  // custom date range, month or year.
  const [range, setRange] = useState(() => presetRange("month"));

  const { data: transactions, loading } = useCachedResource(TRANSACTIONS_CACHE_KEY, fetchTransactions);
  const { series, totalIncome, totalExpense } = computeProgression(transactions, range);

  return (
    <div className="bg-white dark:bg-gray-900 -mx-4 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5">
      {/* One row on every screen: smaller title on phones so the filter
          fits on the right beside it. */}
      <div className="flex items-center justify-between gap-2 sm:gap-3 mb-4 sm:mb-5">
        <h2 className="text-sm sm:text-lg font-bold text-gray-900 dark:text-gray-100 whitespace-nowrap">Finance Overview</h2>
        <DateRangeFilter value={range} onChange={setRange} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-4 sm:mb-5">
        <StatCard
          icon={TrendingDown}
          iconColor="text-orange-600 dark:text-orange-400"
          iconBg="bg-orange-50 dark:bg-orange-950"
          value={loading ? "—" : formatMoney(totalExpense, currency)}
          label="Total Debits"
          href="/expenses"
        />
        <StatCard
          icon={TrendingUp}
          iconColor="text-green-600 dark:text-green-400"
          iconBg="bg-green-50 dark:bg-green-950"
          value={loading ? "—" : formatMoney(totalIncome, currency)}
          label="Total Credits"
          href="/expenses"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-44 sm:h-64 text-gray-400 dark:text-gray-500 text-sm">Loading chart...</div>
      ) : (
        <FinanceChart series={series} currency={currency} title={`Finance Overview · ${rangeLabel(range)}`} />
      )}
    </div>
  );
}
