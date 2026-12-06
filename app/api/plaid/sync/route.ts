import { NextResponse } from "next/server";
import { syncAllPlaidItems } from "../../../../lib/plaidSync";

export async function POST() {
  try {
    const summary = await syncAllPlaidItems();
    return NextResponse.json(summary);
  } catch (error) {
    console.error("Plaid sync error:", error);
    return NextResponse.json(
      { error: "Failed to sync Plaid transactions" },
      { status: 500 }
    );
  }
}
