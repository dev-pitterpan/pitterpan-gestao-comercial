import test from "node:test";
import assert from "node:assert/strict";
import {
  commercialModule,
  commercialModuleLink,
} from "../src/shared/lib/admin/commercial-modules.ts";
import {
  visibleWorkspaces,
  searchRoutines,
  activeRoutine,
} from "../src/shared/lib/admin/workspace-navigation.ts";
import { contentCategories } from "../src/shared/lib/admin/content-categories.ts";

test("módulos funcionais separam vendas, financeiro, clientes e entregas sem aposentar rotinas", () => {
  const modules = visibleWorkspaces("admin");
  const sales = modules.find((item) => item.id === "sales")!;
  assert.deepEqual(
    sales.items.map((item) => item.code),
    ["2001", "2002", "2003", "2008"],
  );
  for (const [module, codes] of [
    ["finance", ["2004", "2005", "2009"]],
    ["customers", ["2006"]],
    ["logistics", ["2007"]],
  ] as const)
    assert.deepEqual(
      modules
        .find((item) => item.id === module)
        ?.items.map((item) => item.code),
      codes,
    );
  for (const [path, code, group] of [
    ["/gestor/vendas/atendimento/", "2003", "orders"],
    ["/gestor/vendas/reembolsos/", "2005", "finance"],
  ]) {
    assert.equal(commercialModule(path)?.id, group);
    assert.equal(
      activeRoutine(modules, path, new URLSearchParams())?.code,
      code,
    );
  }
  assert.equal(
    searchRoutines(modules, "2005")[0].label,
    "Estornos e reembolsos",
  );
  assert.equal(
    visibleWorkspaces("atendimento").some((item) => item.id === "sales"),
    false,
  );
  for (const role of ["gestor", "gerente_compras"] as const)
    for (const id of ["sales", "finance", "customers", "logistics"])
      assert.ok(visibleWorkspaces(role).some((module) => module.id === id));
  for (const id of ["finance", "customers", "logistics"])
    assert.equal(
      visibleWorkspaces("atendimento").some((module) => module.id === id),
      false,
    );
});
test("opções internas mantêm contexto e não transportam status financeiro ou cursores", () => {
  const params = new URLSearchParams({
    start: "2026-11-01",
    end: "2026-11-25",
    category: "balões",
    delivery: "SEDEX",
    fulfillment: "AWAITING",
    status: "CASH_FLOW",
    metric: "net",
    cursor: "bad",
    page: "8",
  });
  const target = new URL(
    commercialModuleLink("/gestor/vendas/reembolsos/", params),
    "https://fixture.test",
  );
  for (const key of ["start", "end", "category", "delivery"])
    assert.equal(target.searchParams.get(key), params.get(key));
  for (const key of ["status", "fulfillment", "metric", "cursor", "page"])
    assert.equal(target.searchParams.has(key), false);
  const orders = contentCategories(
    "/gestor/vendas/",
    new URLSearchParams({ ...Object.fromEntries(params), status: "PAID" }),
    "admin",
  );
  assert.deepEqual(
    orders.map((item) => item.code),
    ["2002", "2003"],
  );
  for (const item of orders) {
    const url = new URL(item.href, "https://fixture.test");
    assert.equal(url.searchParams.get("status"), "PAID");
    assert.equal(url.searchParams.get("delivery"), "SEDEX");
  }
  for (const path of [
    "/gestor/vendas/resumo/",
    "/gestor/clientes/",
    "/gestor/mapa/",
  ])
    assert.equal(contentCategories(path, params, "admin").length, 1);
});
