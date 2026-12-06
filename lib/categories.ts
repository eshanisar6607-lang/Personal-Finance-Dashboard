/**
 * Maps Plaid's personal_finance_category + merchant keywords into our
 * PostgreSQL category IDs (`housing`, `groceries`, `food_dining`,
 * `transportation`, `utilities`, `shopping`, `income`, `transfer`, `other`).
 */
export function mapPlaidCategory(params: {
  amount: number;
  name: string;
  merchantName?: string | null;
  plaidPrimary?: string | null;
  plaidDetailed?: string | null;
}): string {
  const haystack = `${params.merchantName ?? ""} ${params.name}`.toLowerCase();
  const primary = (params.plaidPrimary ?? "").toUpperCase();
  const detailed = (params.plaidDetailed ?? "").toUpperCase();

  if (params.amount < 0 && (primary === "INCOME" || !primary)) {
    return "income";
  }

  if (detailed.includes("GROCERIES")) return "groceries";
  if (
    detailed.includes("COFFEE") ||
    detailed.includes("RESTAURANT") ||
    detailed.includes("FAST_FOOD")
  ) {
    return "food_dining";
  }
  if (
    detailed.includes("INTERNET") ||
    detailed.includes("TELEPHONE") ||
    detailed.includes("ELECTRIC") ||
    detailed.includes("WATER") ||
    detailed.includes("GAS_AND_ELECTRICITY")
  ) {
    return "utilities";
  }

  switch (primary) {
    case "INCOME":
      return "income";
    case "TRANSFER_IN":
    case "TRANSFER_OUT":
    case "LOAN_PAYMENTS":
      return "transfer";
    case "RENT_AND_UTILITIES":
      return detailed.includes("RENT") ? "housing" : "utilities";
    case "FOOD_AND_DRINK":
      return "food_dining";
    case "TRANSPORTATION":
      return "transportation";
    case "GENERAL_MERCHANDISE":
      return "shopping";
    case "HOME_IMPROVEMENT":
      return "housing";
    default:
      break;
  }

  // Fallback merchant keyword heuristics
  if (/(whole foods|trader joe|kroger|aldi|costco|fresh mart|grocery)/i.test(haystack)) {
    return "groceries";
  }
  if (/(uber|lyft|shell|chevron|metro|transit|parking|airline|united)/i.test(haystack)) {
    return "transportation";
  }
  if (/(rent|mortgage|apartment|hoa)/i.test(haystack)) {
    return "housing";
  }
  if (/(electric|water|comcast|verizon|internet|at&t)/i.test(haystack)) {
    return "utilities";
  }
  if (/(starbucks|coffee|cafe|mcdonald|kfc|restaurant|bistro|pizza|doordash)/i.test(haystack)) {
    return "food_dining";
  }
  if (/(amazon|target|walmart|best buy|apple|shop)/i.test(haystack)) {
    return "shopping";
  }

  return params.amount < 0 ? "income" : "other";
}
