import { PlaidClient, PlaidEnvironment } from "plaid";

const env = (process.env.PLAID_ENV || "sandbox").toLowerCase();

export const plaidClient = new PlaidClient({
  environment:
    env === "production"
      ? PlaidEnvironment.Production
      : PlaidEnvironment.Sandbox,
  clientId: process.env.PLAID_CLIENT_ID,
  secret: process.env.PLAID_SECRET,
});