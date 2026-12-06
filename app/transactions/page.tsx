"use client";

import { useCallback, useEffect, useState } from "react";
import type { DashboardData } from "../../lib/types";
import { formatMoney } from "../../lib/format";
import MonthFilterBar from "../../components/MonthFilterBar";
import { Plus, Search } from "lucide-react";

export default function TransactionsPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  // Collapsible add form
  const [showAddForm, setShowAddForm] = useState(false);
  const [date, setDate] = useState("2026-12-06");
  const [merchant, setMerchant] = useState("");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("groceries");

  const loadData = useCallback(
    async (monthOverride?: string, accountOverride?: string) => {
      try {
        const params = new URLSearchParams();
        const m = monthOverride !== undefined ? monthOverride : selectedMonth;
        const acc = accountOverride !== undefined ? accountOverride : selectedAccountId;
        if (m) params.set("month", m);
        if (acc) params.set("accountId", acc);

        const res = await fetch(`/api/dashboard?${params.toString()}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load transactions");

        setData(json);
        if (!monthOverride && !selectedMonth && json.selectedMonth) {
          setSelectedMonth(json.selectedMonth);
        }
        setError("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error loading transactions");
      } finally {
        setLoading(false);
      }
    },
    [selectedMonth, selectedAccountId]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSync() {
    try {
      setSyncing(true);
      setNotice("");
      const res = await fetch("/api/plaid/sync", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Sync failed");
      setNotice(
        `Synced ${json.itemsSynced} institution(s): ${json.added} added, ${json.modified} updated.`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sync");
    } finally {
      setSyncing(false);
    }
  }

  async function handleCategoryChange(
    txId: string,
    newCategoryId: string,
    applyToMerchant = false
  ) {
    const res = await fetch(`/api/transactions/${txId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categoryId: newCategoryId, applyToMerchant }),
    });
    if (res.ok) {
      if (applyToMerchant) {
        setNotice("Rule saved and applied to matching transactions.");
      }
      await loadData();
    }
  }

  async function handleDelete(txId: string) {
    const res = await fetch(`/api/transactions/${txId}`, { method: "DELETE" });
    if (res.ok) {
      await loadData();
    }
  }

  async function handleAddTransaction(e: React.FormEvent) {
    e.preventDefault();
    if (!merchant || !amount || !data) return;

    const selectedCat = data.categories.find((c) => c.id === categoryId);
    const numericAmount = selectedCat?.isIncome
      ? -Math.abs(Number(amount))
      : Math.abs(Number(amount));

    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date,
        merchant,
        amount: numericAmount,
        categoryId,
        accountId: selectedAccountId || undefined,
      }),
    });

    if (res.ok) {
      const nextMonth = date.slice(0, 7);
      setMerchant("");
      setAmount("");
      setShowAddForm(false);
      setSelectedMonth(nextMonth);
      setNotice("Transaction added.");
      await loadData(nextMonth, selectedAccountId);
    }
  }

  const activeMonth = data?.selectedMonth || selectedMonth;
  const filtered = (data?.transactions || []).filter((tx) => {
    const matchesSearch =
      !searchQuery ||
      tx.merchant.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      categoryFilter === "all" || tx.categoryId === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, categorize, add manual entries, and apply merchant rules.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <MonthFilterBar
            activeMonth={activeMonth}
            availableMonths={data?.availableMonths || []}
            selectedAccountId={selectedAccountId}
            accounts={data?.accounts || []}
            onMonthChange={(m) => {
              setSelectedMonth(m);
              loadData(m, selectedAccountId);
            }}
            onAccountChange={(acc) => {
              setSelectedAccountId(acc);
              loadData(activeMonth, acc);
            }}
            onSync={handleSync}
            syncing={syncing}
          />

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            {showAddForm ? "Close Form" : "Add Transaction"}
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-xs font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Collapsible Add Transaction Form */}
      {showAddForm && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            New Manual Transaction
          </h2>
          <form
            onSubmit={handleAddTransaction}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
          >
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
            />
            <input
              type="text"
              placeholder="Merchant or description"
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400 lg:col-span-2"
              required
            />
            <input
              type="number"
              step="0.01"
              placeholder="Amount ($)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
              required
            />
            <div className="flex gap-2">
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-slate-400"
              >
                {(data?.categories || []).map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
              >
                Save
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Search & Category Filter */}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by merchant..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-slate-400 sm:w-64"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-slate-400"
            >
              <option value="all">All Categories</option>
              {(data?.categories || []).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <p className="text-xs font-medium text-slate-500">
            Showing {filtered.length} transaction{filtered.length === 1 ? "" : "s"}
          </p>
        </div>

        {loading && !data ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading transactions...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No transactions match your filters for this month.
          </div>
        ) : (
          <>
            {/* Mobile Card View (< md) */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filtered.map((tx) => (
                <div key={tx.id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {tx.merchant}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {tx.date} • {tx.accountName || "Manual"}
                      </p>
                    </div>
                    <p
                      className={`shrink-0 text-sm font-semibold tabular-nums ${
                        tx.amount < 0 ? "text-emerald-600" : "text-slate-900"
                      }`}
                    >
                      {tx.amount < 0
                        ? `+$${formatMoney(Math.abs(tx.amount))}`
                        : `$${formatMoney(tx.amount)}`}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={tx.categoryId}
                      onChange={(e) =>
                        handleCategoryChange(tx.id, e.target.value, false)
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                    >
                      {(data?.categories || []).map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          handleCategoryChange(tx.id, tx.categoryId, true)
                        }
                        className="font-medium text-indigo-600 hover:text-indigo-700"
                      >
                        Apply rule
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(tx.id)}
                        className="font-medium text-slate-400 hover:text-rose-600"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View (md+) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-5 py-3 font-medium">Merchant</th>
                    <th className="px-5 py-3 font-medium">Account</th>
                    <th className="px-5 py-3 font-medium">Category</th>
                    <th className="px-5 py-3 text-right font-medium">Amount</th>
                    <th className="px-5 py-3 text-right font-medium">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((tx) => (
                    <tr key={tx.id} className="transition hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-500 tabular-nums">
                        {tx.date}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {tx.merchant}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {tx.accountName || "Manual"}
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          value={tx.categoryId}
                          onChange={(e) =>
                            handleCategoryChange(tx.id, e.target.value, false)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 outline-none focus:border-slate-400"
                        >
                          {(data?.categories || []).map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td
                        className={`whitespace-nowrap px-5 py-3.5 text-right font-semibold tabular-nums ${
                          tx.amount < 0 ? "text-emerald-600" : "text-slate-900"
                        }`}
                      >
                        {tx.amount < 0
                          ? `+$${formatMoney(Math.abs(tx.amount))}`
                          : `$${formatMoney(tx.amount)}`}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right text-xs">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              handleCategoryChange(tx.id, tx.categoryId, true)
                            }
                            className="font-medium text-indigo-600 hover:text-indigo-700"
                          >
                            Apply to merchant
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(tx.id)}
                            className="font-medium text-slate-400 hover:text-rose-600"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
