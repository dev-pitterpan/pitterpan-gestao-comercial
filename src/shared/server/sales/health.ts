import type { SqlClient } from "../database/catalog-repository.ts";
export async function readSalesHealth(db: SqlClient, store: string) {
  const state = await db.query<{
    completed_at: string | null;
    last_webhook_at: string | null;
    last_event_applied_at: string | null;
    coverage_from: string | null;
  }>(
    "SELECT completed_at::text,last_webhook_at::text,last_event_applied_at::text,coverage_from::text FROM pitterpan_sales_sync WHERE store=$1",
    [store],
  );
  const queue = await db.query<{
    pending: string;
    failed: string;
    oldest: string | null;
  }>(
    "SELECT count(*) FILTER(WHERE done_at IS NULL)::text AS pending,count(*) FILTER(WHERE done_at IS NULL AND attempts>=10)::text AS failed,min(received_at) FILTER(WHERE done_at IS NULL)::text AS oldest FROM pitterpan_sales_inbox WHERE store=$1",
    [store],
  );
  const transactions = await db.query<{ pending: string; failed: string }>(
    "SELECT count(*) FILTER(WHERE transactions_version IS DISTINCT FROM updated_at)::text AS pending,count(*) FILTER(WHERE transactions_version IS DISTINCT FROM updated_at AND transactions_attempts>=3)::text AS failed FROM pitterpan_sales_orders WHERE store=$1 AND NOT test",
    [store],
  );
  return {
    state: state.rows[0] || null,
    queue: queue.rows[0],
    transactions: transactions.rows[0],
  };
}
