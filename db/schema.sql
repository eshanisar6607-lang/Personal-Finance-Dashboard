-- LedgerFlow PostgreSQL Schema

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Connected bank logins via Plaid Link
CREATE TABLE IF NOT EXISTS plaid_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id TEXT UNIQUE NOT NULL,
  access_token TEXT NOT NULL,
  institution_name TEXT NOT NULL DEFAULT 'Connected Bank',
  cursor TEXT,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Bank accounts, credit cards, loans, investments, and manual wallets
CREATE TABLE IF NOT EXISTS accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plaid_account_id TEXT UNIQUE,
  plaid_item_id UUID REFERENCES plaid_items(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  mask TEXT,
  type TEXT NOT NULL DEFAULT 'depository',
  current_balance NUMERIC(12, 2) NOT NULL DEFAULT 0
);

-- 3. Spending & income categories with monthly budget targets
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  monthly_budget NUMERIC(12, 2) NOT NULL DEFAULT 0,
  is_income BOOLEAN NOT NULL DEFAULT FALSE
);

-- 4. Transactions (synced from Plaid or entered manually)
-- Plaid sign convention: positive = outflow/spending, negative = inflow/income
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plaid_transaction_id TEXT UNIQUE,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  name TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL,
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  is_manual_category BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions (date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions (category_id);
CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions (account_id);

-- 5. Merchant auto-categorization rules
CREATE TABLE IF NOT EXISTS category_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_pattern TEXT UNIQUE NOT NULL,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Default categories
INSERT INTO categories (id, name, color, monthly_budget, is_income) VALUES
  ('housing', 'Housing & Rent', '#6366f1', 1200, false),
  ('groceries', 'Groceries', '#10b981', 400, false),
  ('food_dining', 'Dining & Coffee', '#f59e0b', 200, false),
  ('transportation', 'Transport', '#3b82f6', 150, false),
  ('utilities', 'Utilities & Bills', '#06b6d4', 180, false),
  ('shopping', 'Shopping', '#ec4899', 250, false),
  ('other', 'Other', '#64748b', 150, false),
  ('transfer', 'Transfers', '#94a3b8', 0, false),
  ('income', 'Income / Salary', '#22c55e', 0, true)
ON CONFLICT (id) DO NOTHING;

-- Starter manual wallet account
INSERT INTO accounts (name, type, current_balance)
SELECT 'Cash & Manual Wallet', 'depository', 2500
WHERE NOT EXISTS (SELECT 1 FROM accounts);
