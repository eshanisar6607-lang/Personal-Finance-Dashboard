import { NextRequest, NextResponse } from "next/server";
import { pool } from "../../../lib/db";

export async function POST(req: NextRequest) {
  try {
    const { date, merchant, amount, categoryId, accountId } = await req.json();

    if (!date || !merchant || amount === undefined || !categoryId) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    let resolvedAccountId = accountId || null;
    if (!resolvedAccountId) {
      const accountRes = await pool.query("SELECT id FROM accounts LIMIT 1");
      resolvedAccountId = accountRes.rows[0]?.id ?? null;
    }

    const result = await pool.query(
      `INSERT INTO transactions (account_id, date, name, amount, category_id, is_manual_category)
       VALUES ($1, $2, $3, $4, $5, true)
       RETURNING
         id,
         to_char(date, 'YYYY-MM-DD') AS date,
         name AS merchant,
         amount::float8 AS amount,
         category_id AS "categoryId",
         account_id AS "accountId",
         is_manual_category AS "isManualCategory"`,
      [resolvedAccountId, date, merchant, Number(amount), categoryId]
    );

    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error) {
    console.error("Transaction POST error:", error);
    return NextResponse.json(
      { error: "Transaction cannot be saved" },
      { status: 500 }
    );
  }
}
