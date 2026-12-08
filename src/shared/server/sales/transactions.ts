import { z } from "zod";
import type { ShopifyClient } from "../shopify/client.ts";
import { ShopifyGraphQLError } from "../shopify/client.ts";
import type { SqlClient } from "../database/catalog-repository.ts";

export const transactionSchema = z.object({
  id: z.string().regex(/^gid:\/\/shopify\/OrderTransaction\/\d+$/),
  kind: z.string().max(50),
  status: z.string().max(50),
  processedAt: z.iso.datetime({ offset: true }).nullable(),
  test: z.boolean(),
  gateway: z.string().max(300).nullable(),
  amountSet: z.object({
    shopMoney: z.object({
      amount: z.string().regex(/^\d{1,16}(?:\.\d{1,2})?$/),
      currencyCode: z.string().regex(/^[A-Z]{3}$/),
    }),
  }),
});
export type PaymentTransaction = z.infer<typeof transactionSchema>;
export type TransactionRead =
  | { status: "checked"; transactions: PaymentTransaction[] }
  | {
      status:
        "access_denied" | "unavailable" | "stale" | "truncated" | "failed";
    };
export const transactionQuery = `query OrderMovements($id:ID!) { order(id:$id) {
  updatedAt transactions(first:250) { id kind status processedAt test gateway amountSet { shopMoney { amount currencyCode } } }
} }`;

/** Reads no card details, account numbers, customer fields or gateway receipts. */
export async function readOrderTransactions(
  client: Pick<ShopifyClient, "query">,
  orderId: string,
  updatedAt: string,
): Promise<TransactionRead> {
  try {
    const result = z
      .object({
        order: z
          .object({
            updatedAt: z.iso.datetime({ offset: true }),
            transactions: z.array(transactionSchema),
          })
          .nullable(),
      })
      .parse(await client.query(transactionQuery, { id: orderId }));
    if (!result.order) return { status: "unavailable" };
    if (Date.parse(result.order.updatedAt) !== Date.parse(updatedAt))
      return { status: "stale" };
    const transactions = result.order.transactions;
    if (transactions.length >= 250) return { status: "truncated" };
    if (new Set(transactions.map((tx) => tx.id)).size !== transactions.length)
      return { status: "failed" };
    return { status: "checked", transactions };
  } catch (error) {
    return {
      status:
        error instanceof ShopifyGraphQLError && error.accessDenied
          ? "access_denied"
          : "failed",
    };
  }
}

/** Caller owns the transaction and has locked/upserted the order version first. */
export async function saveOrderTransactions(
  db: SqlClient,
  store: string,
  orderId: string,
  version: string,
  result: TransactionRead,
) {
  const state = await db.query<{ id: string }>(
    `UPDATE pitterpan_sales_orders SET transactions_status=$4,
      transactions_checked_at=CASE WHEN $4='checked' THEN now() ELSE transactions_checked_at END,
      transactions_version=CASE WHEN $4='checked' THEN $3::timestamptz ELSE transactions_version END,
      transactions_attempts=CASE WHEN $4='checked' THEN 0 ELSE transactions_attempts+1 END
      WHERE store=$1 AND id=$2 AND updated_at=$3::timestamptz RETURNING id`,
    [store, orderId, version, result.status],
  );
  if (!state.rows.length || result.status !== "checked") return;
  await db.query(
    "DELETE FROM pitterpan_sales_transactions WHERE store=$1 AND order_id=$2",
    [store, orderId],
  );
  if (!result.transactions.length) return;
  await db.query(
    `INSERT INTO pitterpan_sales_transactions(store,order_id,id,kind,status,processed_at,test,gateway,amount,currency)
    SELECT $1,$2,x.id,x.kind,x.status,x.processed_at,x.test,x.gateway,x.amount,x.currency
    FROM jsonb_to_recordset($3::jsonb) AS x(id text,kind text,status text,processed_at timestamptz,test boolean,gateway text,amount numeric,currency text)`,
    [
      store,
      orderId,
      JSON.stringify(
        result.transactions.map((tx) => ({
          id: tx.id,
          kind: tx.kind,
          status: tx.status,
          processed_at: tx.processedAt,
          test: tx.test,
          gateway: tx.gateway,
          amount: tx.amountSet.shopMoney.amount,
          currency: tx.amountSet.shopMoney.currencyCode,
        })),
      ),
    ],
  );
}

/** Local ledger query: period belongs to the movement, never to the order's creation. */
export async function readCashMovements(
  db: SqlClient,
  store: string,
  start: string,
  end: string,
  page = 1,
  kind = "all",
) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(end) ||
    start > end ||
    !["all", "in", "out"].includes(kind)
  )
    throw new Error("Período ou modalidade inválida.");
  const values = [store, start, end, kind];
  const where = `t.store=$1 AND NOT o.test AND NOT t.test AND t.status='SUCCESS'
    AND t.kind IN ('SALE','CAPTURE','REFUND') AND t.processed_at IS NOT NULL
    AND t.processed_at>=($2::date::timestamp AT TIME ZONE 'America/Sao_Paulo')
    AND t.processed_at<(($3::date+1)::timestamp AT TIME ZONE 'America/Sao_Paulo')
    AND ($4='all' OR ($4='out' AND t.kind='REFUND') OR ($4='in' AND t.kind IN ('SALE','CAPTURE')))`;
  const join = `FROM pitterpan_sales_transactions t JOIN pitterpan_sales_orders o ON o.store=t.store AND o.id=t.order_id`;
  const totals = await db.query<{
    currency: string;
    received: string;
    refunded: string;
    net: string;
    movements: string;
  }>(
    `SELECT t.currency, COALESCE(sum(t.amount) FILTER(WHERE t.kind IN ('SALE','CAPTURE')),0)::text AS received,
    COALESCE(sum(t.amount) FILTER(WHERE t.kind='REFUND'),0)::text AS refunded,
    sum(CASE WHEN t.kind='REFUND' THEN -t.amount ELSE t.amount END)::text AS net,count(*)::text AS movements
    ${join} WHERE ${where} GROUP BY t.currency ORDER BY t.currency`,
    values,
  );
  const total = totals.rows.reduce((n, row) => n + Number(row.movements), 0);
  const pages = Math.max(1, Math.ceil(total / 25));
  const current = Math.max(1, Math.min(pages, Math.floor(page) || 1));
  const rows = await db.query<{
    id: string;
    order_id: string;
    name: string;
    kind: string;
    processed_at: string;
    amount: string;
    currency: string;
    gateway: string | null;
  }>(
    `SELECT t.id,t.order_id,o.name,t.kind,t.processed_at::text,t.amount::text,t.currency,t.gateway ${join}
    WHERE ${where} ORDER BY t.processed_at DESC,t.id DESC LIMIT 25 OFFSET $5`,
    [...values, (current - 1) * 25],
  );
  const coverage = await db.query<{
    orders: string;
    checked: string;
    unverified: string;
    failed: string;
    undated: string;
    last_checked: string | null;
  }>(
    `SELECT count(*)::text AS orders,
    count(*) FILTER(WHERE transactions_status='checked' AND transactions_version=updated_at)::text AS checked,
    count(*) FILTER(WHERE transactions_status<>'checked' OR transactions_version IS DISTINCT FROM updated_at)::text AS unverified,
    count(*) FILTER(WHERE transactions_status IN ('failed','access_denied','unavailable','truncated','stale'))::text AS failed,
    (SELECT count(*)::text FROM pitterpan_sales_transactions t WHERE t.store=$1 AND NOT t.test AND t.status='SUCCESS' AND t.kind IN ('SALE','CAPTURE','REFUND') AND t.processed_at IS NULL) AS undated,
    max(transactions_checked_at)::text AS last_checked
    FROM pitterpan_sales_orders WHERE store=$1 AND NOT test`,
    [store],
  );
  const reconciliation = await db.query<{ mismatches: string }>(
    `SELECT count(*)::text AS mismatches FROM pitterpan_sales_orders o
    LEFT JOIN LATERAL (
      SELECT COALESCE(sum(t.amount) FILTER(WHERE t.kind IN ('SALE','CAPTURE')),0) AS received,
      COALESCE(sum(t.amount) FILTER(WHERE t.kind='REFUND'),0) AS refunded,
      count(*) FILTER(WHERE t.currency<>o.currency) AS other_currency
      FROM pitterpan_sales_transactions t WHERE t.store=o.store AND t.order_id=o.id AND NOT t.test AND t.status='SUCCESS'
    ) movement ON true
    WHERE o.store=$1 AND NOT o.test AND o.transactions_status='checked' AND o.transactions_version=o.updated_at
    AND (abs(o.received-movement.received)>0.01 OR abs(o.refunded-movement.refunded)>0.01 OR movement.other_currency>0)`,
    [store],
  );
  return {
    rows: rows.rows,
    totals: totals.rows,
    coverage: {
      ...coverage.rows[0],
      mismatches: reconciliation.rows[0].mismatches,
    },
    total,
    page: current,
    pages,
  };
}
