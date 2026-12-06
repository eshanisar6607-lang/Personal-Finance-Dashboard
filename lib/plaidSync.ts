import { pool } from "./db";
import { plaidClient } from "./plaid";
import { mapPlaidCategory } from "./categories";

export interface SyncSummary {
  itemsSynced: number;
  added: number;
  modified: number;
  removed: number;
}

async function loadMerchantRules(): Promise<
  Array<{ merchant_pattern: string; category_id: string }>
> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS category_rules (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      merchant_pattern TEXT UNIQUE NOT NULL,
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  const res = await pool.query(
    `SELECT merchant_pattern, category_id FROM category_rules`
  );
  return res.rows;
}

function resolveCategoryWithRules(
  rules: Array<{ merchant_pattern: string; category_id: string }>,
  params: {
    amount: number;
    name: string;
    merchantName?: string | null;
    plaidPrimary?: string | null;
    plaidDetailed?: string | null;
  }
): string {
  const haystack = `${params.merchantName ?? ""} ${params.name}`.toLowerCase();
  for (const rule of rules) {
    const pattern = rule.merchant_pattern.trim().toLowerCase();
    if (pattern && haystack.includes(pattern)) {
      return rule.category_id;
    }
  }
  return mapPlaidCategory(params);
}

export async function syncPlaidItem(item: {
  id: string;
  access_token: string;
  cursor: string | null;
}): Promise<{ added: number; modified: number; removed: number }> {
  const rules = await loadMerchantRules();

  // Refresh latest account balances
  const accountsRes = await plaidClient.accounts.get({
    access_token: item.access_token,
  });

  const accountIdMap = new Map<string, string>();
  for (const acc of accountsRes.accounts) {
    const accRow = await pool.query(
      `INSERT INTO accounts (plaid_account_id, plaid_item_id, name, mask, type, current_balance)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (plaid_account_id)
       DO UPDATE SET
         name = EXCLUDED.name,
         mask = EXCLUDED.mask,
         current_balance = EXCLUDED.current_balance
       RETURNING id`,
      [
        acc.account_id,
        item.id,
        acc.name,
        acc.mask,
        acc.type,
        acc.balances.current ?? 0,
      ]
    );
    accountIdMap.set(acc.account_id, accRow.rows[0].id);
  }

  let cursor = item.cursor ?? undefined;
  let hasMore = true;
  let addedCount = 0;
  let modifiedCount = 0;
  let removedCount = 0;

  while (hasMore) {
    const syncRes = await plaidClient.transactions.sync({
      access_token: item.access_token,
      cursor,
      count: 100,
    });

    const upsertList = [...syncRes.added, ...syncRes.modified];
    for (const tx of upsertList) {
      const dbAccountId = accountIdMap.get(tx.account_id) ?? null;
      const displayMerchant = tx.merchant_name || tx.name;
      const categoryId = resolveCategoryWithRules(rules, {
        amount: tx.amount,
        name: tx.name,
        merchantName: tx.merchant_name,
        plaidPrimary: tx.personal_finance_category?.primary,
        plaidDetailed: tx.personal_finance_category?.detailed,
      });

      await pool.query(
        `INSERT INTO transactions (
           plaid_transaction_id,
           account_id,
           date,
           name,
           amount,
           category_id,
           is_manual_category
         )
         VALUES ($1, $2, $3, $4, $5, $6, false)
         ON CONFLICT (plaid_transaction_id) DO UPDATE SET
           date = EXCLUDED.date,
           name = EXCLUDED.name,
           amount = EXCLUDED.amount,
           account_id = COALESCE(EXCLUDED.account_id, transactions.account_id),
           category_id = CASE
             WHEN transactions.is_manual_category THEN transactions.category_id
             ELSE EXCLUDED.category_id
           END`,
        [
          tx.transaction_id,
          dbAccountId,
          tx.authorized_date || tx.date,
          displayMerchant,
          tx.amount,
          categoryId,
        ]
      );
    }

    if (syncRes.removed.length > 0) {
      const removedIds = syncRes.removed.map((r) => r.transaction_id);
      await pool.query(
        `DELETE FROM transactions WHERE plaid_transaction_id = ANY($1::text[])`,
        [removedIds]
      );
    }

    addedCount += syncRes.added.length;
    modifiedCount += syncRes.modified.length;
    removedCount += syncRes.removed.length;
    cursor = syncRes.next_cursor;
    hasMore = syncRes.has_more;
  }

  await pool.query(
    `UPDATE plaid_items
     SET cursor = $1, last_synced_at = NOW()
     WHERE id = $2`,
    [cursor ?? null, item.id]
  );

  return {
    added: addedCount,
    modified: modifiedCount,
    removed: removedCount,
  };
}

export async function syncAllPlaidItems(): Promise<SyncSummary> {
  const itemsRes = await pool.query(
    `SELECT id, access_token, cursor FROM plaid_items`
  );

  let added = 0;
  let modified = 0;
  let removed = 0;

  for (const item of itemsRes.rows) {
    const res = await syncPlaidItem(item);
    added += res.added;
    modified += res.modified;
    removed += res.removed;
  }

  return {
    itemsSynced: itemsRes.rows.length,
    added,
    modified,
    removed,
  };
}
