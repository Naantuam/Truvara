import { useState } from "react";
import { Tags, Plus, X, Loader2 } from "lucide-react";
import api from "../../api";
import useCachedResource from "../../useCachedResource";
import { TRANSACTION_CATEGORIES_CACHE_KEY, fetchTransactionCategories } from "../../transactionHelpers";

const GROUPS = [
  { type: "INCOME", title: "Credits" },
  { type: "EXPENSE", title: "Debits" },
];

// Settings > Transaction Categories (admin:settings:manage only). The preset
// list can't be changed; a company adds its own on top. Removing one leaves
// transactions already filed under it as they are.
export default function CategoriesSettings() {
  const { data: list, setData: setList, loading, error: loadError } = useCachedResource(TRANSACTION_CATEGORIES_CACHE_KEY, fetchTransactionCategories);
  const [name, setName] = useState("");
  const [type, setType] = useState("EXPENSE");
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  const [error, setError] = useState(null);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api.post("/transactions/categories/", { name, type });
      setList((prev) => [...(prev || []), res.data]);
      setName("");
    } catch (err) {
      setError(err.response?.data?.detail || "Couldn't add the category.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (category) => {
    if (!window.confirm(`Remove "${category.name}"? Transactions already filed under it keep it; it just can't be picked for new ones.`)) return;
    setRemovingId(category.id);
    setError(null);
    try {
      await api.delete(`/transactions/categories/${category.id}/`);
      setList((prev) => (prev || []).filter((c) => c.id !== category.id));
    } catch (err) {
      setError(err.response?.data?.detail || "Couldn't remove the category.");
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div id="categories" className="bg-white dark:bg-gray-900 -mx-4 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5 scroll-mt-4">
      <div className="flex items-center gap-2 mb-1">
        <Tags className="w-4 h-4 sm:w-5 sm:h-5 text-brand-500 dark:text-gold-400" />
        <h2 className="text-sm sm:text-lg font-bold text-brand-600 dark:text-gold-300">Transaction Categories</h2>
      </div>
      <p className="text-xs text-gray-900 dark:text-gray-100 mb-3">
        Everyone picks a transaction's category from this list. The standard ones are always there; add your own below.
      </p>

      {loading ? (
        <div className="flex items-center gap-2 py-4 text-sm text-gray-900 dark:text-gray-100">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading categories...
        </div>
      ) : loadError ? (
        <p className="text-sm text-red-600 dark:text-red-400 py-2">Couldn't load the categories. Refresh the page to try again.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {GROUPS.map((g) => (
            <section key={g.type}>
              <h3 className="text-[0.625rem] font-semibold uppercase tracking-wider text-gold-700 dark:text-gold-400 mb-1.5">{g.title}</h3>
              <ul className="flex flex-wrap gap-1.5">
                {(list || [])
                  .filter((c) => c.type === g.type)
                  .map((c) => (
                    <li
                      key={c.id || c.name}
                      className={`inline-flex items-center gap-1 min-h-7 rounded-full border text-[0.6875rem] font-semibold ${
                        c.preset
                          ? "px-2.5 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100"
                          : "pl-2.5 pr-1 border-brand-500 bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300"
                      }`}
                    >
                      {c.name}
                      {!c.preset && (
                        <button
                          type="button"
                          onClick={() => handleRemove(c)}
                          disabled={removingId === c.id}
                          aria-label={`Remove ${c.name}`}
                          title="Remove"
                          className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-brand-100 dark:hover:bg-brand-900 disabled:opacity-40"
                        >
                          {removingId === c.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <X className="w-3 h-3" />}
                        </button>
                      )}
                    </li>
                  ))}
              </ul>
            </section>
          ))}

          <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-2 pt-1">
            <label className="flex-1 min-w-[10rem] text-xs font-semibold text-gray-900 dark:text-gray-100">
              New category
              <input
                type="text"
                value={name}
                maxLength={40}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Generator Repairs"
                className="mt-1 w-full h-9 px-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm font-normal text-gray-900 dark:text-gray-100"
              />
            </label>
            <label className="text-xs font-semibold text-gray-900 dark:text-gray-100">
              For
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="mt-1 block h-9 px-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm font-normal text-gray-900 dark:text-gray-100"
              >
                <option value="EXPENSE">Debits</option>
                <option value="INCOME">Credits</option>
              </select>
            </label>
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg bg-gold-500 hover:bg-gold-600 text-gray-900 text-sm font-semibold disabled:opacity-40"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Add
            </button>
          </form>
          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
        </div>
      )}
    </div>
  );
}
