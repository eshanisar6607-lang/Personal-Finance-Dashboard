import { NextResponse } from "next/server";
import { plaidClient } from "../../../../lib/plaid";

export async function POST() {
  try {
    const response = await plaidClient.link.createToken({
      user: { client_user_id: "user-1" },
      client_name: "Personal Finance Dashboard",
      products: ["transactions"],
      country_codes: ["US"],
      language: "en",
    });

    return NextResponse.json({ link_token: response.link_token });
  } catch (error) {
    console.error("Create link token error:", error);
    return NextResponse.json(
      { error: "Failed to create link token" },
      { status: 500 }
    );
  }
}