"use client";

import { useCallback, useEffect, useState } from "react";
import type { Account, DashboardData } from "../../lib/types";
import { formatMoney } from "../../lib/format";
import ConnectBankButton from "../../components/ConnectBankButton";
import { RefreshCw } from "lucide-react";

const GROUP_ORDER = [
  { key: "depository", label: "Cash & Banking" },
  { key: "credit", label: "Credit Cards" },
  { key: "investment", label: "Investments & Retirement" },
  { key: "loan", label: "Loans & Credit Lines" },
];

export default function AccountsPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Local budget drafts keyed by category id
  const [budgetDrafts, setBudgetDrafts] = useState<Record<string, string>>({});
  const [savingBudgetId, setSavingBudgetId] = useState<string | null>(null);

  const loadAccountsAndBudgets = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard");
      const json: DashboardData = await res.json();
      if (!res.ok) throw new Error("Failed to load accounts");

      setData(json);
      const drafts: Record<string, string> = {};
      for (const cat of json.categories) {
        drafts[cat.id] = String(cat.monthlyBudget);
      }
      setBudgetDrafts(drafts);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccountsAndBudgets();
  }, [loadAccountsAndBudgets]);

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
      await loadAccountsAndBudgets();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sync");
    } finally {
      setSyncing(false);
    }
  }

  async function handleSaveBudget(catId: string) {
    try {
      setSavingBudgetId(catId);
      const res = await fetch(`/api/categories/${catId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ monthlyBudget: Number(budgetDrafts[catId] || 0) }),
      });
      if (!res.ok) throw new Error("Could not update budget");
      setNotice("Monthly budget updated.");
      await loadAccountsAndBudgets();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save budget");
    } finally {
      setSavingBudgetId(null);
    }
  }

  const accounts = data?.accounts || [];
  const grouped = new Map<string, Account[]>();
  for (const acc of accounts) {
    const key = acc.type.toLowerCase();
    const list = grouped.get(key) || [];
    list.push(acc);
    grouped.set(key, list);
  }

  const sumByType = (type: string) =>
    (grouped.get(type) || []).reduce((s, a) => s + a.currentBalance, 0);

  const spendingCategories = (data?.categories || []).filter(
    (c) => !c.isIncome && c.id !== "transfer"
  );

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Accounts & Budgets
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage connected financial institutions and monthly spending limits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing..." : "Sync All"}
          </button>

          <ConnectBankButton
            onConnected={() => {
              setNotice("Bank connected and accounts synced.");
              loadAccountsAndBudgets();
            }}
          />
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

      {/* Balance Summary Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Cash & Banking
          </p>
          <p className="mt-1.5 text-xl font-semibold text-slate-900 tabular-nums">
            ${formatMoney(sumByType("depository"))}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Credit Balances
          </p>
          <p className="mt-1.5 text-xl font-semibold text-slate-900 tabular-nums">
            ${formatMoney(sumByType("credit"))}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Investments
          </p>
          <p className="mt-1.5 text-xl font-semibold text-slate-900 tabular-nums">
            ${formatMoney(sumByType("investment"))}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Loans
          </p>
          <p className="mt-1.5 text-xl font-semibold text-slate-900 tabular-nums">
            ${formatMoney(sumByType("loan"))}
          </p>
        </div>
      </section>

      {/* Main Content Grid: Grouped Accounts + Category Budgets */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Connected Accounts Grouped by Type */}
        <div className="space-y-4 lg:col-span-7">
          {loading && !data ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Loading accounts...
            </div>
          ) : (
            GROUP_ORDER.map((group) => {
              const list = grouped.get(group.key) || [];
              if (list.length === 0) return null;

              return (
                <div
                  key={group.key}
                  className="rounded-2xl border border-slate-200/80 bg-white shadow-xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      {group.label}
                    </h2>
                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                      ${formatMoney(sumByType(group.key))}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {list.map((acc) => (
                      <div
                        key={acc.id}
                        className="flex items-center justify-between gap-4 px-5 py-3.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {acc.name}{" "}
                            {acc.mask ? (
                              <span className="text-slate-400 font-normal">
                                •••• {acc.mask}
                              </span>
                            ) : null}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {acc.institutionName || "Manual Account"}
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-semibold text-slate-900 tabular-nums">
                          ${formatMoney(acc.currentBalance)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Monthly Category Budgets */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900">
              Monthly Category Budgets
            </h2>
            <p className="mt-0.5 mb-4 text-xs text-slate-500">
              Set monthly spending targets for each expense category.
            </p>

            <div className="divide-y divide-slate-100">
              {spendingCategories.map((cat) => {
                const draft = budgetDrafts[cat.id] ?? String(cat.monthlyBudget);
                const isDirty = Number(draft) !== cat.monthlyBudget;
                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <span className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.name}
                    </span>

                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <span className="pointer-events-none absolute left-2.5 top-1.5 text-xs text-slate-400">
                          $
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="10"
                          value={draft}
                          onChange={(e) =>
                            setBudgetDrafts((prev) => ({
                              ...prev,
                              [cat.id]: e.target.value,
                            }))
                          }
                          className="w-24 rounded-lg border border-slate-200 py-1 pl-6 pr-2 text-right text-sm tabular-nums outline-none focus:border-slate-400"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={!isDirty || savingBudgetId === cat.id}
                        onClick={() => handleSaveBudget(cat.id)}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                      >
                        {savingBudgetId === cat.id ? "..." : "Save"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
