import type {
  Account,
  Category,
  CategoryBreakdownItem,
  DailySpendPoint,
  DashboardData,
  MonthlyTrendPoint,
  Transaction,
} from "./types";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split("-");
  const idx = Number(m) - 1;
  return `${MONTH_NAMES[idx] ?? m} '${y.slice(-2)}`;
}

function getPrevMonth(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function getRecentMonths(endMonth: string, count = 6): string[] {
  const [y, m] = endMonth.split("-").map(Number);
  const months: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return months;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function computeDashboardData(params: {
  selectedMonth?: string | null;
  accountId?: string | null;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
}): DashboardData {
  const categoryMap = new Map(params.categories.map((c) => [c.id, c]));

  const accountFiltered = params.accountId
    ? params.transactions.filter((t) => t.accountId === params.accountId)
    : params.transactions;

  const monthSet = new Set<string>();
  for (const tx of accountFiltered) {
    if (tx.date && tx.date.length >= 7) {
      monthSet.add(tx.date.slice(0, 7));
    }
  }
  const now = new Date();
  const currentYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  monthSet.add(currentYm);

  const availableMonths = Array.from(monthSet).sort((a, b) => b.localeCompare(a));
  const selectedMonth =
    params.selectedMonth && /^\d{4}-\d{2}$/.test(params.selectedMonth)
      ? params.selectedMonth
      : availableMonths[0] ?? currentYm;

  const prevMonth = getPrevMonth(selectedMonth);
  const trendMonths = getRecentMonths(selectedMonth, 6);

  const isExpense = (tx: Transaction): boolean => {
    const cat = categoryMap.get(tx.categoryId);
    if (cat?.isIncome || tx.categoryId === "income" || tx.categoryId === "transfer") {
      return false;
    }
    return tx.amount > 0;
  };

  const isIncome = (tx: Transaction): boolean => {
    if (tx.categoryId === "transfer") return false;
    const cat = categoryMap.get(tx.categoryId);
    return tx.amount < 0 || Boolean(cat?.isIncome);
  };

  const monthTxs = accountFiltered.filter((t) => t.date.startsWith(selectedMonth));
  const prevMonthTxs = accountFiltered.filter((t) => t.date.startsWith(prevMonth));

  const totalSpent = round2(monthTxs.filter(isExpense).reduce((s, t) => s + t.amount, 0));
  const prevMonthSpent = round2(
    prevMonthTxs.filter(isExpense).reduce((s, t) => s + t.amount, 0)
  );
  const spentDeltaPct =
    prevMonthSpent > 0 ? round2(((totalSpent - prevMonthSpent) / prevMonthSpent) * 100) : null;

  const totalIncome = round2(
    monthTxs.filter(isIncome).reduce((s, t) => s + Math.abs(t.amount), 0)
  );
  const netSaved = round2(totalIncome - totalSpent);

  const spendCategories = params.categories.filter(
    (c) => !c.isIncome && c.id !== "transfer"
  );
  const totalBudget = round2(
    spendCategories.reduce((s, c) => s + Number(c.monthlyBudget || 0), 0)
  );
  const budgetUsedPct = totalBudget > 0 ? round2((totalSpent / totalBudget) * 100) : 0;

  // Monthly 6-month trend
  const monthlyTrends: MonthlyTrendPoint[] = trendMonths.map((ym) => {
    const txs = accountFiltered.filter((t) => t.date.startsWith(ym));
    const spending = round2(txs.filter(isExpense).reduce((s, t) => s + t.amount, 0));
    const income = round2(txs.filter(isIncome).reduce((s, t) => s + Math.abs(t.amount), 0));
    return {
      month: ym,
      label: formatMonthLabel(ym),
      spending,
      income,
      net: round2(income - spending),
    };
  });

  // Category breakdown (include all non-income, non-transfer categories)
  const catStats = new Map<string, { spent: number; count: number }>();
  for (const tx of monthTxs) {
    if (!isExpense(tx)) continue;
    const prev = catStats.get(tx.categoryId) ?? { spent: 0, count: 0 };
    catStats.set(tx.categoryId, {
      spent: prev.spent + tx.amount,
      count: prev.count + 1,
    });
  }

  const categoryBreakdown: CategoryBreakdownItem[] = spendCategories
    .map((cat) => {
      const entry = catStats.get(cat.id) ?? { spent: 0, count: 0 };
      const spent = round2(entry.spent);
      const budget = Number(cat.monthlyBudget || 0);
      return {
        id: cat.id,
        name: cat.name,
        color: cat.color,
        monthlyBudget: budget,
        spent,
        percentage: totalSpent > 0 ? round2((spent / totalSpent) * 100) : 0,
        budgetUsedPct: budget > 0 ? Math.min(100, round2((spent / budget) * 100)) : 0,
        count: entry.count,
      };
    })
    .sort((a, b) => b.spent - a.spent);

  const topCategory =
    categoryBreakdown.find((c) => c.spent > 0) ?? null;

  // Daily spending pace
  const [yNum, mNum] = selectedMonth.split("-").map(Number);
  const daysInMonth = new Date(yNum, mNum, 0).getDate();
  const dailyMap = new Map<number, number>();
  for (const tx of monthTxs) {
    if (!isExpense(tx)) continue;
    const day = Number(tx.date.slice(8, 10));
    dailyMap.set(day, (dailyMap.get(day) ?? 0) + tx.amount);
  }

  const dailySpending: DailySpendPoint[] = [];
  let running = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const daily = round2(dailyMap.get(day) ?? 0);
    running = round2(running + daily);
    const budgetPace = totalBudget > 0 ? round2((totalBudget / daysInMonth) * day) : 0;
    dailySpending.push({
      day,
      daily,
      cumulative: running,
      budgetPace,
    });
  }

  return {
    selectedMonth,
    availableMonths,
    accounts: params.accounts,
    categories: params.categories,
    transactions: monthTxs,
    monthlyTrends,
    dailySpending,
    categoryBreakdown,
    summary: {
      totalSpent,
      prevMonthSpent,
      spentDeltaPct,
      totalIncome,
      netSaved,
      totalBudget,
      budgetUsedPct,
      topCategory,
    },
  };
}
