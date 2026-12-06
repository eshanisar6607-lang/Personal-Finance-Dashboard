# LedgerFlow — Personal Finance Dashboard

A full-stack personal finance and expense tracking dashboard built with **Next.js (App Router)**, **TypeScript**, **Plaid API**, **PostgreSQL**, and **Recharts**. Connect bank accounts securely, organize transactions into categories with custom merchant rules, set monthly budgets, and visualize where your money goes each month.

> **Live Demo:** _Add your Vercel URL here after deploying_

---

## Screenshots

> Add screenshots of your running app in `public/screenshots/` and link them here:
> - Overview Dashboard (`/`): `![Overview Dashboard](public/screenshots/overview.png)`
> - Transactions & Rules (`/transactions`): `![Transactions](public/screenshots/transactions.png)`
> - Accounts & Budgets (`/accounts`): `![Accounts & Budgets](public/screenshots/accounts.png)`

---

## Features

- **Bank Connectivity (Plaid Link + Sync):** Connect institutions via Plaid Link (`plaid` v52 + `react-plaid-link`) and pull incremental updates with cursor-based `/transactions/sync`.
- **Smart Categorization & Rules:** Maps Plaid `personal_finance_category` values and merchant names into clean spending categories, preserves manual category overrides (`is_manual_category`), and supports one-click **Apply to merchant** rules.
- **Monthly Budgets:** Customize monthly budget targets per category and track progress with color-coded indicators.
- **Clean Visualizations:**
  - **Where Your Money Goes** — Interactive category donut chart with center total and share breakdown.
  - **Monthly Cash Flow** — 6-month grouped bar chart comparing income vs. spending.
  - **Daily Spending Pace** — Cumulative monthly spend plotted against a steady budget pace line.
- **Multi-Page Responsive UI:** Dedicated **Overview** (`/`), **Transactions** (`/transactions`), and **Accounts & Budgets** (`/accounts`) pages designed for both desktop and mobile.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4
- **Database:** PostgreSQL (`pg` driver, parameterized SQL queries)
- **Banking API:** Plaid (`plaid` Node SDK + `react-plaid-link`)
- **Charts & Icons:** Recharts, Lucide React

---

## Database Schema

The full PostgreSQL schema lives in [`db/schema.sql`](db/schema.sql) and includes five tables:

- `plaid_items` — Linked bank items, access tokens, institution names, and sync cursors
- `accounts` — Checking, savings, credit, loan, investment, and manual accounts
- `categories` — Spending/income categories, chart colors, and monthly budget limits
- `transactions` — Synced and manual transactions (Plaid sign convention: `+` outflow, `-` inflow)
- `category_rules` — Persistent merchant pattern overrides

---

## Getting Started Locally

### 1. Clone and install dependencies

```bash
git clone https://github.com/<your-username>/ledgerflow-finance-dashboard.git
cd ledgerflow-finance-dashboard
npm install
```

### 2. Set up PostgreSQL

Create a PostgreSQL database (for example on [Neon](https://neon.tech) or locally), then run [`db/schema.sql`](db/schema.sql) against it to create the tables and default categories.

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

```env
DATABASE_URL="postgresql://user:password@host:5432/finance_dashboard?sslmode=require"
PLAID_CLIENT_ID="your_plaid_client_id"
PLAID_SECRET="your_plaid_sandbox_secret"
PLAID_ENV="sandbox"
```

### 4. Run the development server

```bash
npm run dev
```

Open `http://localhost:3000`.

### Testing with Plaid Sandbox

1. Navigate to **Accounts & Budgets** (`/accounts`) and click **Connect Bank**.
2. Pick any sandbox institution (e.g., *First Platypus Bank* or *Tartan Bank*) and sign in with Plaid's sandbox test credentials:
   - **Username:** `user_good`
   - **Password:** `pass_good`
3. Click **Sync All** if transactions take a moment to populate after linking.

---

## Deploying to Vercel

1. Push this repository to GitHub (`.env.local` is ignored by `.gitignore`).
2. Import the repository in [Vercel](https://vercel.com/new).
3. Add `DATABASE_URL`, `PLAID_CLIENT_ID`, `PLAID_SECRET`, and `PLAID_ENV` under **Project Settings → Environment Variables**.
4. Deploy and add the live URL to the top of this README and your GitHub repository **About** section.
