import { NextRequest, NextResponse } from "next/server";
import { plaidClient } from "../../../../lib/plaid";
import { pool } from "../../../../lib/db";
import { syncPlaidItem } from "../../../../lib/plaidSync";

export async function POST(req: NextRequest) {
  try {
    const { public_token, institution_name } = await req.json();

    const exchangeRes = await plaidClient.item.exchangePublicToken({
      public_token,
    });
    const { access_token, item_id } = exchangeRes;

    const itemResult = await pool.query(
      `INSERT INTO plaid_items (item_id, access_token, institution_name)
       VALUES ($1, $2, $3)
       ON CONFLICT (item_id) DO UPDATE SET access_token = EXCLUDED.access_token
       RETURNING id, access_token, cursor`,
      [item_id, access_token, institution_name || "Connected Bank"]
    );
    const savedItem = itemResult.rows[0];

    const syncResult = await syncPlaidItem(savedItem);

    return NextResponse.json({ success: true, sync: syncResult });
  } catch (error) {
    console.error("Exchange token error:", error);
    return NextResponse.json(
      { error: "Failed to connect bank account" },
      { status: 500 }
    );
  }
}
