"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { DashboardData } from "../lib/types";
import { formatMoney, formatMonthDisplay } from "../lib/format";
import CategoryChart from "../components/CategoryChart";
import MonthlyTrendChart from "../components/MonthlyTrendChart";
import DailyPaceChart from "../components/DailyPaceChart";
import MonthFilterBar from "../components/MonthFilterBar";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";

export default function OverviewPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<string>("");
  const [error, setError] = useState<string>("");

  const loadDashboard = useCallback(
    async (monthOverride?: string, accountOverride?: string) => {
      try {
        const params = new URLSearchParams();
        const m = monthOverride !== undefined ? monthOverride : selectedMonth;
        const acc = accountOverride !== undefined ? accountOverride : selectedAccountId;
        if (m) params.set("month", m);
        if (acc) params.set("accountId", acc);

        const res = await fetch(`/api/dashboard?${params.toString()}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load dashboard");

        setData(json);
        if (!monthOverride && !selectedMonth && json.selectedMonth) {
          setSelectedMonth(json.selectedMonth);
        }
        setError("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error loading dashboard");
      } finally {
        setLoading(false);
      }
    },
    [selectedMonth, selectedAccountId]
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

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
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sync transactions");
    } finally {
      setSyncing(false);
    }
  }

  if (loading && !data) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-40 flex items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
          Loading financial overview...
        </div>
      </main>
    );
  }

  const summary = data?.summary;
  const activeMonth = data?.selectedMonth || selectedMonth;
  const chartData = (data?.categoryBreakdown || [])
    .filter((c) => c.spent > 0)
    .map((c) => ({
      name: c.name,
      value: c.spent,
      color: c.color,
      percentage: c.percentage,
    }));

  const recentTransactions = (data?.transactions || []).slice(0, 6);
  const categoryNameMap = new Map(
    (data?.categories || []).map((c) => [c.id, c])
  );

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Monthly Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Clear breakdown of your spending, cash flow, and budgets for{" "}
            {formatMonthDisplay(activeMonth)}.
          </p>
        </div>

        <MonthFilterBar
          activeMonth={activeMonth}
          availableMonths={data?.availableMonths || []}
          selectedAccountId={selectedAccountId}
          accounts={data?.accounts || []}
          onMonthChange={(m) => {
            setSelectedMonth(m);
            loadDashboard(m, selectedAccountId);
          }}
          onAccountChange={(acc) => {
            setSelectedAccountId(acc);
            loadDashboard(activeMonth, acc);
          }}
          onSync={handleSync}
          syncing={syncing}
        />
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

      {/* 4 Clean KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Total Spent
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            ${formatMoney(summary?.totalSpent ?? 0)}
          </p>
          <div className="mt-2 text-xs">
            {summary?.spentDeltaPct !== null && summary?.spentDeltaPct !== undefined ? (
              <span
                className={`inline-flex items-center gap-0.5 font-medium ${
                  summary.spentDeltaPct > 0 ? "text-rose-600" : "text-emerald-600"
                }`}
              >
                {summary.spentDeltaPct > 0 ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                )}
                {Math.abs(summary.spentDeltaPct)}% vs previous month
              </span>
            ) : (
              <span className="text-slate-400">First recorded month</span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Monthly Income
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-emerald-600 tabular-nums">
            ${formatMoney(summary?.totalIncome ?? 0)}
          </p>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            Net cash flow:{" "}
            <span
              className={`font-semibold ${
                (summary?.netSaved ?? 0) >= 0 ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              {(summary?.netSaved ?? 0) >= 0 ? "+" : "-"}$
              {formatMoney(Math.abs(summary?.netSaved ?? 0))}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Monthly Budget
            </p>
            <Link
              href="/accounts"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Adjust
            </Link>
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {summary?.budgetUsedPct ?? 0}%{" "}
            <span className="text-sm font-normal text-slate-400">used</span>
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.min(100, summary?.budgetUsedPct ?? 0)}%`,
                backgroundColor:
                  (summary?.budgetUsedPct ?? 0) > 95
                    ? "#ef4444"
                    : (summary?.budgetUsedPct ?? 0) > 80
                    ? "#f59e0b"
                    : "#6366f1",
              }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Top Category
          </p>
          {summary?.topCategory ? (
            <>
              <p className="mt-2 truncate text-xl font-semibold tracking-tight text-slate-900">
                {summary.topCategory.name}
              </p>
              <p className="mt-2 text-xs text-slate-500 tabular-nums">
                ${formatMoney(summary.topCategory.spent)} ({summary.topCategory.percentage}% of
                spending)
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-400">No expenses yet</p>
          )}
        </div>
      </section>

      {/* Primary Charts: Donut + Ranked Category Breakdown */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">
            Where Your Money Goes
          </h2>
          <p className="mb-4 mt-0.5 text-xs text-slate-500">
            Share of total spending by category
          </p>
          <CategoryChart data={chartData} totalSpent={summary?.totalSpent ?? 0} />

          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            {chartData.slice(0, 6).map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5"
              >
                <span className="flex items-center gap-1.5 truncate font-medium text-slate-700">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="ml-2 text-slate-500 tabular-nums">
                  {item.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Spending by Category
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Monthly spend compared against category targets
              </p>
            </div>
            <Link
              href="/accounts"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Edit budgets
            </Link>
          </div>

          <div className="space-y-4">
            {(data?.categoryBreakdown || []).map((cat) => (
              <div key={cat.id}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium text-slate-800">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    {cat.name}
                  </span>
                  <span className="text-xs text-slate-600 tabular-nums">
                    <span className="font-semibold text-slate-900">
                      ${formatMoney(cat.spent)}
                    </span>{" "}
                    / ${cat.monthlyBudget}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${cat.budgetUsedPct}%`,
                      backgroundColor:
                        cat.spent > cat.monthlyBudget && cat.monthlyBudget > 0
                          ? "#ef4444"
                          : cat.budgetUsedPct > 85
                          ? "#f59e0b"
                          : cat.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Secondary Charts: Monthly Cash Flow + Daily Spending Pace */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Monthly Cash Flow
          </h2>
          <p className="mb-4 mt-0.5 text-xs text-slate-500">
            6-month comparison of income vs. expenses
          </p>
          <MonthlyTrendChart data={data?.monthlyTrends || []} />
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Daily Spending Pace
          </h2>
          <p className="mb-4 mt-0.5 text-xs text-slate-500">
            Cumulative monthly spending against your steady budget pace
          </p>
          <DailyPaceChart data={data?.dailySpending || []} />
        </div>
      </section>

      {/* Recent Transactions Preview */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Recent Transactions
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Latest activity for {formatMonthDisplay(activeMonth)}
            </p>
          </div>
          <Link
            href="/transactions"
            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            No transactions recorded for this month yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentTransactions.map((tx) => {
              const cat = categoryNameMap.get(tx.categoryId);
              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {tx.merchant}
                    </p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                      <span>{tx.date}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: cat?.color || "#94a3b8" }}
                        />
                        {cat?.name || "Other"}
                      </span>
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
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
