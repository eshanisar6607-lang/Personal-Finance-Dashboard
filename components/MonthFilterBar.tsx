"use client";

import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import type { Account } from "../lib/types";
import { formatMonthDisplay, stepYearMonth } from "../lib/format";

export default function MonthFilterBar({
  activeMonth,
  availableMonths,
  selectedAccountId,
  accounts,
  onMonthChange,
  onAccountChange,
  onSync,
  syncing,
}: {
  activeMonth: string;
  availableMonths: string[];
  selectedAccountId: string;
  accounts: Account[];
  onMonthChange: (month: string) => void;
  onAccountChange: (accountId: string) => void;
  onSync?: () => void;
  syncing?: boolean;
}) {
  const monthOptions = Array.from(
    new Set([activeMonth, ...availableMonths].filter(Boolean))
  ).sort((a, b) => b.localeCompare(a));

  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
      {/* Month Switcher */}
      <div className="inline-flex items-center justify-between rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
        <button
          type="button"
          onClick={() => onMonthChange(stepYearMonth(activeMonth || "2026-12", -1))}
          className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <select
          value={activeMonth}
          onChange={(e) => onMonthChange(e.target.value)}
          className="bg-transparent px-2 py-1 text-sm font-medium text-slate-800 outline-none"
        >
          {monthOptions.map((ym) => (
            <option key={ym} value={ym}>
              {formatMonthDisplay(ym)}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onMonthChange(stepYearMonth(activeMonth || "2026-12", 1))}
          className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100"
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Account Filter */}
      <select
        value={selectedAccountId}
        onChange={(e) => onAccountChange(e.target.value)}
        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-xs outline-none focus:border-slate-400"
      >
        <option value="">All Accounts ({accounts.length})</option>
        {accounts.map((acc) => (
          <option key={acc.id} value={acc.id}>
            {acc.name} {acc.mask ? `•••• ${acc.mask}` : ""}
          </option>
        ))}
      </select>

      {onSync && (
        <button
          type="button"
          onClick={onSync}
          disabled={syncing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Syncing..." : "Sync"}
        </button>
      )}
    </div>
  );
}
