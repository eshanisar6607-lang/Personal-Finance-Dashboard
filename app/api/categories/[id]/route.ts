import { NextRequest, NextResponse } from "next/server";
import { pool } from "../../../../lib/db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { monthlyBudget } = await req.json();

    const parsed = Number(monthlyBudget);
    if (Number.isNaN(parsed) || parsed < 0) {
      return NextResponse.json(
        { error: "Budget must be a non-negative number" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `UPDATE categories
       SET monthly_budget = $1
       WHERE id = $2
       RETURNING id, name, color, monthly_budget::float8 AS "monthlyBudget", is_income AS "isIncome"`,
      [parsed, id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    return NextResponse.json(result.rows[0]);
  } catch (error) {
    console.error("Category PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to update category budget" },
      { status: 500 }
    );
  }
}
