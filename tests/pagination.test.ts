import test from "node:test";
import assert from "node:assert/strict";
import {
  paginationPages,
  paginationHref,
  requestedPage,
} from "../src/shared/lib/admin/pagination.ts";
import { checkoutPageIndex } from "../src/shared/server/sales/checkout-pagination.ts";

test("paginação mantém limites, vizinhança e tamanho compacto mesmo com milhares de páginas", () => {
  assert.deepEqual(paginationPages(1, 1), [1]);
  assert.deepEqual(paginationPages(50, 100, true), [1, "gap", 50, "gap", 100]);
  assert.deepEqual(paginationPages(1, 1000), [1, 2, 3, 4, 5, "gap", 1000]);
  assert.deepEqual(paginationPages(500, 1000), [
    1,
    "gap",
    499,
    500,
    501,
    "gap",
    1000,
  ]);
  assert.deepEqual(paginationPages(1000, 1000), [
    1,
    "gap",
    996,
    997,
    998,
    999,
    1000,
  ]);
  for (let pages = 1; pages < 80; pages++)
    for (let page = 1; page <= pages; page++) {
      const items = paginationPages(page, pages);
      const numbers = items.filter((x) => typeof x === "number");
      assert.ok(items.length <= 7);
      assert.ok(numbers.includes(page));
      assert.equal(numbers[0], 1);
      assert.equal(numbers.at(-1), pages);
      assert.equal(new Set(numbers).size, numbers.length);
    }
});
test("saltar de página preserva filtro, ordenação, cliente, outras paginações e âncora", () => {
  const url = new URL(
    paginationHref(
      "/gestor/clientes/?page=3&pedidos=2&customer=gid%3A%2F%2Fshopify%2FCustomer%2F5&sort=orders&start=2026-12-01#compras-cliente",
      5,
      "pedidos",
    ),
    "https://example.test",
  );
  assert.equal(url.searchParams.get("page"), "3");
  assert.equal(url.searchParams.get("pedidos"), "5");
  assert.equal(url.searchParams.get("customer"), "gid://shopify/Customer/5");
  assert.equal(url.searchParams.get("sort"), "orders");
  assert.equal(url.searchParams.get("start"), "2026-12-01");
  assert.equal(url.hash, "#compras-cliente");
  assert.equal(
    new URL(
      paginationHref(
        "/gestor/?secao=prioridades&fila=prepare",
        4,
        "pendencias",
      ),
      "https://example.test",
    ).searchParams.get("pendencias"),
    "4",
  );
});
test("acesso direto recusa valores vazios, fracionados e fora do total", () => {
  for (const value of [
    "",
    "0",
    "-1",
    "2.5",
    "NaN",
    "1e2",
    "999999999999999999999",
    "11",
  ])
    assert.equal(requestedPage(value, 10), null);
  assert.equal(requestedPage("5", 10), 5);
  assert.equal(requestedPage("10", 10), 10);
});
test("índice de checkouts permite acesso à página 5 sem baixar todos os pedidos", async () => {
  let calls = 0;
  const client = {
    async query<T>(_query: string, variables: Record<string, unknown>) {
      calls++;
      const start = variables.after
        ? Number(String(variables.after).slice(1))
        : 0;
      const end = Math.min(261, start + 250);
      return {
        abandonedCheckouts: {
          edges: Array.from({ length: end - start }, (_, i) => ({
            cursor: `c${start + i + 1}`,
          })),
          pageInfo: { hasNextPage: end < 261, endCursor: `c${end}` },
        },
      } as T;
    },
  };
  const index = await checkoutPageIndex(client, "fixture");
  assert.equal(index.total, 261);
  assert.equal(index.pages, 11);
  assert.equal(index.cursors[4], "c100");
  assert.equal(index.cursors[10], "c250");
  assert.equal(calls, 2);
  const stuck = {
    async query<T>() {
      return {
        abandonedCheckouts: {
          edges: [],
          pageInfo: { hasNextPage: true, endCursor: null },
        },
      } as T;
    },
  };
  await assert.rejects(checkoutPageIndex(stuck, "fixture"), /não avançou/);
});
