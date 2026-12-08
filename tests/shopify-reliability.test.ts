import test from "node:test";
import assert from "node:assert/strict";
import {
  ShopifyClient,
  retryableShopifyRead,
  ShopifyMutationOutcomeError,
} from "../src/shared/server/shopify/client.ts";
import { checkoutPageBoundary } from "../src/shared/server/sales/checkout-pagination.ts";
const config = {
  SHOPIFY_STORE_DOMAIN: "fixture.myshopify.com",
  SHOPIFY_ADMIN_ACCESS_TOKEN: "fixture-token",
};
test("mutações com resultado incerto não são reenviadas automaticamente", async (t) => {
  assert.equal(
    retryableShopifyRead("# comentário\nquery A { shop { id } }"),
    true,
  );
  assert.equal(
    retryableShopifyRead("# comentário\nmutation M { example }"),
    false,
  );
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    throw Error("network");
  });
  await assert.rejects(
    () => new ShopifyClient(config).query("mutation M { example }"),
    ShopifyMutationOutcomeError,
  );
  assert.equal(calls, 1);
});
test("frete percorre a página seguinte e não encaminha token para um Link externo", async (t) => {
  const urls: string[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: URL | string, init: RequestInit) => {
      urls.push(String(url));
      assert.equal(
        new Headers(init.headers).get("X-Shopify-Access-Token"),
        "fixture-token",
      );
      const second = String(url).includes("page_info=second");
      return Response.json(
        {
          checkouts: [
            {
              id: second ? 5000 : 1,
              currency: "BRL",
              shipping_lines: [
                { title: "PAC", price: second ? "12.50" : "0.00" },
              ],
            },
          ],
        },
        {
          headers: {
            link: second
              ? '<https://attacker.invalid/next>; rel="next"'
              : '<https://fixture.myshopify.com/admin/api/2026-07/checkouts.json?page_info=second>; rel="next"',
          },
        },
      );
    },
  );
  const result = await new ShopifyClient(config).abandonedCheckoutShippingBatch(
    ["1", "5000", "9000"],
  );
  assert.equal(result.get("5000")?.lines[0].price, "12.50");
  assert.equal(result.has("9000"), false);
  assert.equal(urls.length, 2);
  await assert.rejects(() =>
    new ShopifyClient(config).abandonedCheckoutShippingBatch(["1x"]),
  );
});
test("páginas de checkout: primeira página usa só contagem e a última parte da ponta mais próxima", async () => {
  let calls = 0;
  const client = {
    query: async <T>(
      q: string,
      v: Record<string, unknown> = {},
    ): Promise<T> => {
      calls++;
      if (q.includes("CheckoutCount"))
        return {
          abandonedCheckoutsCount: { count: 103, precision: "EXACT" },
        } as T;
      const offset = Number(String(v.after || "c0").slice(1));
      const count = Number(v.first);
      return {
        abandonedCheckouts: {
          edges: Array.from({ length: count }, (_, i) => ({
            cursor: `c${offset + i + 1}`,
          })),
          pageInfo: { hasNextPage: true, endCursor: `c${offset + count}` },
        },
      } as T;
    },
  };
  const first = await checkoutPageBoundary(client, "created_at:today", 1);
  assert.equal(calls, 1);
  assert.equal(first.after, null);
  assert.equal(first.reverse, true);
  const last = await checkoutPageBoundary(client, "created_at:today", 5);
  assert.equal(calls, 2);
  assert.equal(last.reverse, false);
  assert.equal(last.first, 3);
  assert.equal(last.after, null);
  const third = await checkoutPageBoundary(client, "created_at:today", 3);
  assert.equal(third.reverse, false);
  assert.equal(third.after, "c28");
  const clamped = await checkoutPageBoundary(client, "created_at:today", 999);
  assert.equal(clamped.page, 5);
});

test("histórico só registra cobertura ampla com escopo e a reconciliação incremental inclui pedidos antigos", async (t) => {
  const { PGlite } = await import("@electric-sql/pglite");
  const { readFile } = await import("node:fs/promises");
  const db = new PGlite();
  const globals = globalThis as typeof globalThis & { catalogPool?: unknown };
  const previousPool = globals.catalogPool;
  const keys = [
    "DATABASE_URL",
    "SHOPIFY_SALES_STORE_DOMAIN",
    "SHOPIFY_SALES_CLIENT_ID",
    "SHOPIFY_SALES_CLIENT_SECRET",
    "SHOPIFY_SALES_BACKFILL_FROM",
  ];
  const previous = keys.map((key) => process.env[key]);
  try {
    await db.exec(
      await readFile(
        new URL("../src/shared/server/sales/schema.sql", import.meta.url),
        "utf8",
      ),
    );
    globals.catalogPool = {
      query: db.query.bind(db),
      connect: async () => ({ query: db.query.bind(db), release() {} }),
    };
    for (const [index, value] of [
      "postgresql://fixture.invalid/test",
      "fixture.myshopify.com",
      "fixture",
      "fixture",
      "2020-01-01",
    ].entries())
      process.env[keys[index]] = value;
    let granted = false;
    const filters: string[] = [];
    t.mock.method(
      globalThis,
      "fetch",
      async (url: string | URL, options: RequestInit) => {
        if (String(url).includes("/oauth/"))
          return Response.json({
            access_token: "fixture-token",
            expires_in: 86399,
          });
        const { query, variables } = JSON.parse(String(options.body));
        if (query.includes("SalesHistoryScopes"))
          return Response.json({
            data: {
              currentAppInstallation: {
                accessScopes: granted
                  ? [{ handle: "read_orders" }, { handle: "read_all_orders" }]
                  : [{ handle: "read_orders" }],
              },
            },
          });
        if (query.includes("orders(first:5")) {
          filters.push(variables.filter);
          return Response.json({
            data: {
              orders: {
                nodes: [],
                pageInfo: { hasNextPage: false, endCursor: null },
              },
            },
          });
        }
        throw Error("Consulta inesperada no teste");
      },
    );
    const { syncSalesPage } =
      await import("../src/shared/server/sales/sync.ts");
    await assert.rejects(() => syncSalesPage(), /read_all_orders/);
    const denied = await db.query<{
      coverage_from: string | null;
      lease_id: string | null;
    }>("SELECT coverage_from::text,lease_id FROM pitterpan_sales_sync");
    assert.equal(denied.rows[0].coverage_from, null);
    assert.equal(denied.rows[0].lease_id, null);
    granted = true;
    await syncSalesPage();
    assert.match(filters[0], /created_at:>=2020-01-01/);
    await syncSalesPage();
    assert.ok(!filters[1].includes("created_at:"));
    assert.match(filters[1], /updated_at:>=/);
  } finally {
    globals.catalogPool = previousPool;
    keys.forEach((key, index) => {
      if (previous[index] === undefined) delete process.env[key];
      else process.env[key] = previous[index];
    });
    await db.close();
  }
});
