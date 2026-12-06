import { NextRequest, NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { computeDashboardData } from "../../../lib/analytics";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const month = req.nextUrl.searchParams.get("month");
  const accountId = req.nextUrl.searchParams.get("accountId");

  try {

    const categoriesRes = await pool.query(`
      SELECT
        id,
        name,
        color,
        monthly_budget::float8 AS "monthlyBudget",
        is_income AS "isIncome"
      FROM categories
      ORDER BY is_income ASC, name ASC
    `);

    const accountsRes = await pool.query(`
      SELECT
        a.id,
        a.name,
        a.mask,
        a.type,
        a.current_balance::float8 AS "currentBalance",
        p.institution_name AS "institutionName",
        p.last_synced_at AS "lastSyncedAt"
      FROM accounts a
      LEFT JOIN plaid_items p ON a.plaid_item_id = p.id
      ORDER BY a.name ASC
    `);

    const transactionsRes = await pool.query(`
      SELECT
        t.id,
        to_char(t.date, 'YYYY-MM-DD') AS date,
        t.name AS merchant,
        t.amount::float8 AS amount,
        COALESCE(t.category_id, 'other') AS "categoryId",
        t.account_id AS "accountId",
        a.name AS "accountName",
        t.is_manual_category AS "isManualCategory"
      FROM transactions t
      LEFT JOIN accounts a ON t.account_id = a.id
      ORDER BY t.date DESC, t.created_at DESC
    `);

    const payload = computeDashboardData({
      selectedMonth: month,
      accountId,
      accounts: accountsRes.rows,
      categories: categoriesRes.rows,
      transactions: transactionsRes.rows,
    });

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Dashboard GET error:", error);
    return NextResponse.json(
      { error: "database error" },
      { status: 500 }
    );
  }
}
