export interface Category {
  id: string;
  name: string;
  color: string;
  monthlyBudget: number;
  isIncome?: boolean;
}

export interface Account {
  id: string;
  name: string;
  mask: string | null;
  type: string;
  currentBalance: number;
  institutionName?: string | null;
  lastSyncedAt?: string | null;
}

export interface Transaction {
  id: string;
  date: string;
  merchant: string;
  amount: number; // Positive = spending/outflow, Negative = income/refund
  categoryId: string;
  accountId?: string | null;
  accountName?: string | null;
  isManualCategory?: boolean;
}

export interface MonthlyTrendPoint {
  month: string; // YYYY-MM
  label: string; // e.g. "Dec '26"
  spending: number;
  income: number;
  net: number;
}

export interface DailySpendPoint {
  day: number;
  daily: number;
  cumulative: number;
  budgetPace: number;
}

export interface CategoryBreakdownItem {
  id: string;
  name: string;
  color: string;
  monthlyBudget: number;
  spent: number;
  percentage: number;
  budgetUsedPct: number;
  count: number;
}

export interface DashboardData {
  selectedMonth: string;
  availableMonths: string[];
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  monthlyTrends: MonthlyTrendPoint[];
  dailySpending: DailySpendPoint[];
  categoryBreakdown: CategoryBreakdownItem[];
  summary: {
    totalSpent: number;
    prevMonthSpent: number;
    spentDeltaPct: number | null;
    totalIncome: number;
    netSaved: number;
    totalBudget: number;
    budgetUsedPct: number;
    topCategory: CategoryBreakdownItem | null;
  };
}
