import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
test.beforeEach(async ({ context }) => {
  await context.addCookies([
    JSON.parse(
      await readFile(new URL(".session.json", import.meta.url), "utf8"),
    ),
  ]);
});
test("rotas protegidas exigem sessão", async ({ browser }) => {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:3211/gestor/vendas/movimentacoes/");
    await expect(page).toHaveURL(/\/login\//);
    expect(
      (
        await context.request.get(
          "http://127.0.0.1:3211/api/admin/sales/transactions/",
        )
      ).status(),
    ).toBe(401);
    expect(
      (
        await context.request.post(
          "http://127.0.0.1:3211/api/admin/sales/transactions/",
        )
      ).status(),
    ).toBe(401);
  } finally {
    await context.close();
  }
});
test("filtros ficam no topo, abrem por categoria e devolvem o foco ao fechar", async ({
  page,
}) => {
  await page.goto("/gestor/vendas/");
  await expect(
    page.getByRole("heading", { name: "Pedidos", exact: true }),
  ).toBeVisible();
  const button = page.getByRole("combobox", {
    name: /Situação do atendimento/,
  });
  await button.click();
  await expect(
    page.getByRole("listbox").filter({ visible: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await expect(page.locator("#workspace-header-query")).toContainText(
    "Categoria do produto",
  );
});
test("movimentações exibem dados sintéticos por data da transação e sem overflow", async ({
  page,
}, info) => {
  await page.goto(
    "/gestor/vendas/movimentacoes/?start=2026-11-01&end=2026-11-30",
  );
  await expect(
    page.getByRole("heading", { name: "Movimentações", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "01/11/2026 — 30/11/2026" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Histórico de movimentações" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "TEST-1001 ↗" })).toBeVisible();
  await expect(page.getByText("R$ 95,00", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: info.outputPath("movimentacoes.png"),
    fullPage: true,
  });
});
test("qualidade pagina no servidor e permite abrir diretamente qualquer página", async ({
  page,
}, info) => {
  await page.goto("/gestor/produtos/qualidade/");
  await expect(
    page.getByRole("heading", { name: "Qualidade cadastral", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Fila de revisão cadastral" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Página 3", exact: true }).click();
  await expect(page).toHaveURL(/page=3/);
  await expect(
    page.getByRole("button", { name: "Página 3", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  const jump = page.getByRole("spinbutton", { name: "Ir para página" });
  await jump.fill("2");
  await jump.press("Enter");
  await expect(page).toHaveURL(/page=2/);
  await expect(
    page.getByRole("button", { name: "Página 2", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: info.outputPath("qualidade.png"),
    fullPage: true,
  });
});

test("agenda mantém foco ao buscar no servidor e encontra fornecedor fora da página inicial", async ({
  page,
}) => {
  await page.goto("/gestor/agenda/");
  await page.getByRole("button", { name: "Fornecedores", exact: true }).click();
  const search = page.getByRole("textbox", {
    name: "Buscar fornecedor",
    exact: true,
  });
  await expect(search).toBeVisible();
  const loaded = page.waitForResponse(
    (response) =>
      response.url().includes("/api/admin/agenda/?") &&
      new URL(response.url()).searchParams.get("supplierSearch") ===
        "Fornecedor teste 026",
  );
  await search.fill("Fornecedor teste 026");
  await loaded;
  await expect(
    page.getByRole("button", { name: /^Fornecedor teste 026/ }),
  ).toBeVisible();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("Fornecedor teste 026");
});

test("WinThor conecta um computador de teste e publica somente uma leitura completa", async ({
  page,
  request,
}, info) => {
  await page.goto("/gestor/winthor/estoque-por-loja/");
  await expect(
    page.getByRole("heading", { name: "Estoque por loja", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Posições de estoque", exact: true }).or(
      page.getByRole("heading", {
        name: "Aguardando a primeira leitura do WinThor",
        exact: true,
      }),
    ),
  ).toBeVisible();
  const hadSnapshot =
    (await page
      .getByRole("heading", { name: "Posições de estoque", exact: true })
      .count()) > 0;
  await expect(
    page.getByRole("link", { name: "Baixar conector Windows" }),
  ).toHaveAttribute("href", "/integrations/winthor/conector-winthor.zip");
  const response = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/admin/winthor/connectors/") &&
      r.request().method() === "POST",
  );
  await page
    .getByRole("button", {
      name: /Gerar chave do computador|Substituir chave do computador/,
    })
    .click();
  const { token } = await (await response).json();
  await expect(
    page.getByRole("button", { name: "Copiar chave", exact: true }),
  ).toBeVisible();
  const id = randomUUID();
  const send = (body: unknown) =>
    request.post("/api/integrations/winthor/stock/", {
      headers: { Authorization: `Bearer ${token}` },
      data: body,
    });
  expect(
    (
      await send({
        action: "start",
        id,
        observedAt: new Date().toISOString(),
        expectedRows: 9,
        branches: [{ code: "03", name: "Filial sintética" }],
      })
    ).status(),
  ).toBe(200);
  expect((await send({ action: "finish", id })).status()).toBe(409);
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: hadSnapshot
        ? "Posições de estoque"
        : "Aguardando a primeira leitura do WinThor",
      exact: true,
    }),
  ).toBeVisible();
  const rows = Array.from({ length: 9 }, (_, i) => ({
    branch: "03",
    product: String(i + 1),
    name: `Produto WinThor de teste ${i + 1}`,
    barcode: "",
    unit: "UN",
    balance: "12.123456" as string | null,
    reserved: null,
  }));
  rows[0].name = "";
  rows[0].balance = null;
  const fullDescription = "Descrição WinThor de teste preservada. ".repeat(20);
  rows[1].name = fullDescription.trim();
  rows[1].balance = "0.1234567890123456789";
  rows[2].balance = "9".repeat(126);
  expect((await send({ action: "batch", id, batch: 0, rows })).status()).toBe(
    200,
  );
  expect((await send({ action: "finish", id })).status()).toBe(200);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Posições de estoque", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("12,123456", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Descrições não informadas na origem", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Descrição não informada na origem", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Saldos não informados na origem", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("0,1234567890123456789", { exact: true }),
  ).toBeVisible();
  const missingRow = page
    .getByRole("row")
    .filter({ hasText: "Código WinThor 1 ·" });
  await expect(
    missingRow.locator('td[data-label="Saldo gerencial"]'),
  ).toHaveText("Não informado");
  await page.getByText("Ver descrição completa", { exact: true }).click();
  await expect(page.locator("details[open]")).toContainText(
    fullDescription.trim(),
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
  await page.getByRole("link", { name: "Página 2", exact: true }).click();
  await expect(page).toHaveURL(/page=2/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
  await page.screenshot({
    path: info.outputPath("winthor-estoque.png"),
    fullPage: true,
  });
});
