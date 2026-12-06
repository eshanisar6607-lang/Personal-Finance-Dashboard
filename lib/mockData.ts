import { Category, Transaction } from "./types";

export const INITIAL_CATEGORIES: Category[] = [
  { id: "housing", name: "Housing & Rent", color: "#6366f1", monthlyBudget: 1200 },
  { id: "groceries", name: "Groceries", color: "#10b981", monthlyBudget: 400 },
  { id: "food_dining", name: "Dining & Coffee", color: "#f59e0b", monthlyBudget: 200 },
  { id: "transportation", name: "Transport", color: "#3b82f6", monthlyBudget: 150 },
  { id: "utilities", name: "Utilities & Bills", color: "#06b6d4", monthlyBudget: 180 },
  { id: "shopping", name: "Shopping", color: "#ec4899", monthlyBudget: 250 },
  { id: "income", name: "Income / Salary", color: "#22c55e", monthlyBudget: 0, isIncome: true },
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  { id: "t1", date: "2026-12-01", merchant: "Monthly Salary Deposit", amount: -3200, categoryId: "income" },
  { id: "t2", date: "2026-12-01", merchant: "City Apartments Rent", amount: 1150, categoryId: "housing" },
  { id: "t3", date: "2026-12-02", merchant: "Fresh Mart Groceries", amount: 112.5, categoryId: "groceries" },
  { id: "t4", date: "2026-12-03", merchant: "Starbucks Coffee", amount: 7.25, categoryId: "food_dining" },
  { id: "t5", date: "2026-12-03", merchant: "Uber Ride", amount: 24.0, categoryId: "transportation" },
  { id: "t6", date: "2026-12-04", merchant: "Electric & Internet Bill", amount: 145.0, categoryId: "utilities" },
  { id: "t7", date: "2026-12-05", merchant: "Amazon Order", amount: 89.99, categoryId: "shopping" },
  { id: "t8", date: "2026-12-05", merchant: "Burger Bistro", amount: 34.5, categoryId: "food_dining" },
  { id: "t9", date: "2026-12-06", merchant: "Green Valley Market", amount: 96.4, categoryId: "groceries" },
];