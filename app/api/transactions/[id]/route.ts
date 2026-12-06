import { NextRequest, NextResponse } from "next/server";
import { pool } from "../../../../lib/db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { categoryId, applyToMerchant } = await req.json();

    const result = await pool.query(
      `UPDATE transactions
       SET category_id = $1, is_manual_category = true
       WHERE id = $2
       RETURNING id, name, category_id AS "categoryId"`,
      [categoryId, id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ error: "No transaction found" }, { status: 404 });
    }

    const updated = result.rows[0];

    if (applyToMerchant && updated.name) {
      const pattern = String(updated.name).trim().toLowerCase();
      if (pattern.length >= 2) {
        await pool.query(`
          CREATE TABLE IF NOT EXISTS category_rules (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            merchant_pattern TEXT UNIQUE NOT NULL,
            category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `);

        await pool.query(
          `INSERT INTO category_rules (merchant_pattern, category_id)
           VALUES ($1, $2)
           ON CONFLICT (merchant_pattern)
           DO UPDATE SET category_id = EXCLUDED.category_id`,
          [pattern, categoryId]
        );

        await pool.query(
          `UPDATE transactions
           SET category_id = $1, is_manual_category = true
           WHERE LOWER(name) LIKE $2`,
          [categoryId, `%${pattern}%`]
        );
      }
    }

    return NextResponse.json({
      id: updated.id,
      categoryId: updated.categoryId,
    });
  } catch (error) {
    console.error("Transaction PATCH error:", error);
    return NextResponse.json(
      { error: "Category cannot be updated" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const result = await pool.query(
      `DELETE FROM transactions WHERE id = $1 RETURNING id`,
      [id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ error: "No transaction found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("Transaction DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to delete transaction" },
      { status: 500 }
    );
  }
}
