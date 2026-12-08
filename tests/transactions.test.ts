import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import {
  readOrderTransactions,
  saveOrderTransactions,
  readCashMovements,
  type PaymentTransaction,
} from "../src/shared/server/sales/transactions.ts";
import { ShopifyGraphQLError } from "../src/shared/server/shopify/client.ts";
const store = "fixture.myshopify.com",
  version = "2026-12-08T12:00:00Z",
  id = "gid://shopify/Order/1";
function tx(
  n: number,
  kind = "SALE",
  processedAt: string | null = "2026-12-01T13:00:00Z",
  amount = "100.00",
  currency = "BRL",
): PaymentTransaction {
  return {
    id: `gid://shopify/OrderTransaction/${n}`,
    kind,
    status: "SUCCESS",
    processedAt,
    test: false,
    gateway: "fixture",
    amountSet: { shopMoney: { amount, currencyCode: currency } },
  };
}
test("leitura financeira rejeita permissão, versão diferente, duplicação e limite; nenhum caso vira zero confirmado", async () => {
  const client = (order: unknown) => ({
    query: async <T>() => ({ order }) as T,
  });
  assert.equal(
    (await readOrderTransactions(client(null), id, version)).status,
    "unavailable",
  );
  assert.equal(
    (
      await readOrderTransactions(
        client({ updatedAt: "2026-12-08T12:01:00Z", transactions: [] }),
        id,
        version,
      )
    ).status,
    "stale",
  );
  assert.equal(
    (
      await readOrderTransactions(
        client({ updatedAt: version, transactions: [tx(1), tx(1)] }),
        id,
        version,
      )
    ).status,
    "failed",
  );
  assert.equal(
    (
      await readOrderTransactions(
        client({
          updatedAt: version,
          transactions: Array.from({ length: 250 }, (_, i) => tx(i)),
        }),
        id,
        version,
      )
    ).status,
    "truncated",
  );
  assert.equal(
    (
      await readOrderTransactions(
        {
          query: async () => {
            throw new ShopifyGraphQLError(["ACCESS_DENIED"]);
          },
        },
        id,
        version,
      )
    ).status,
    "access_denied",
  );
  assert.deepEqual(
    await readOrderTransactions(
      client({ updatedAt: version, transactions: [] }),
      id,
      version,
    ),
    { status: "checked", transactions: [] },
  );
});
test("movimentações usam a data da transação; ignoram autorização, falha e teste; preservam moedas, estorno parcial e versão", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      await readFile(
        new URL("../src/shared/server/sales/schema.sql", import.meta.url),
        "utf8",
      ),
    );
    await db.query(
      `INSERT INTO pitterpan_sales_orders(store,id,name,processed_at,updated_at,financial_status,fulfillment_status,test,currency,total,received,refunded,net)
      VALUES($1,$2,'PP-1','2026-09-01',$3,'PARTIALLY_REFUNDED','FULFILLED',false,'BRL',100,100,25,75)`,
      [store, id, version],
    );
    const rows = [
      tx(1, "SALE", "2026-09-01T13:00:00Z"),
      tx(2, "REFUND", "2026-12-01T13:00:00Z", "25.10"),
      tx(3, "AUTHORIZATION"),
      { ...tx(4), status: "FAILURE" },
      { ...tx(5), test: true },
      tx(6, "CAPTURE", null),
      tx(7, "CAPTURE", "2026-12-02T13:00:00Z", "0.10"),
      tx(8, "CAPTURE", "2026-12-03T13:00:00Z", "0.20"),
      tx(9, "SALE", "2026-12-03T13:00:00Z", "12.50", "USD"),
    ];
    await saveOrderTransactions(db, store, id, version, {
      status: "checked",
      transactions: rows,
    });
    await saveOrderTransactions(db, store, id, version, {
      status: "checked",
      transactions: rows,
    });
    const december = await readCashMovements(
      db,
      store,
      "2026-12-01",
      "2026-12-31",
    );
    assert.equal(december.total, 4);
    const brl = december.totals.find((row) => row.currency === "BRL")!;
    assert.equal(brl.received, "0.30");
    assert.equal(brl.refunded, "25.10");
    assert.equal(brl.net, "-24.80");
    assert.equal(
      december.totals.find((row) => row.currency === "USD")!.net,
      "12.50",
    );
    assert.equal(december.coverage.undated, "1");
    assert.equal(december.coverage.checked, "1");
    assert.equal(december.coverage.mismatches, "1");
    assert.equal(
      (await readCashMovements(db, store, "2026-09-01", "2026-09-30")).totals[0]
        .received,
      "100.00",
    );
    assert.equal(
      (await readCashMovements(db, store, "2026-12-01", "2026-12-31", 1, "out"))
        .total,
      1,
    );
    assert.equal(
      (
        await readCashMovements(
          db,
          "other.myshopify.com",
          "2026-12-01",
          "2026-12-31",
        )
      ).total,
      0,
    );
    await saveOrderTransactions(db, store, id, "2026-12-07T12:00:00Z", {
      status: "checked",
      transactions: [],
    });
    assert.equal(
      (await readCashMovements(db, store, "2026-12-01", "2026-12-31")).total,
      4,
    );
    await saveOrderTransactions(db, store, id, version, {
      status: "access_denied",
    });
    assert.equal(
      (await readCashMovements(db, store, "2026-12-01", "2026-12-31")).coverage
        .unverified,
      "1",
    );
    assert.equal(
      (
        await db.query<{ n: number }>(
          "SELECT count(*)::int AS n FROM pitterpan_sales_transactions",
        )
      ).rows[0].n,
      9,
    );
  } finally {
    await db.close();
  }
});
