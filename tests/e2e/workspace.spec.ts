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
    page.getByRole("heading", { name: "Produtos por filial", exact: true }).or(
      page.getByRole("heading", {
        name: "Aguardando a primeira leitura do WinThor",
        exact: true,
      }),
    ),
  ).toBeVisible();
  const hadSnapshot =
    (await page
      .getByRole("heading", { name: "Produtos por filial", exact: true })
      .count()) > 0;
  await expect(
    page.getByRole("button", {
      name: /Gerar chave do computador|Substituir chave do computador/,
    }),
  ).toHaveCount(0);
  await page.goto("/gestor/administracao/winthor/");
  await expect(
    page.getByRole("heading", { name: "Integração WinThor", exact: true }),
  ).toBeVisible();
  const setup = page.locator("details").filter({
    has: page.getByText("Chave e configuração do computador", {
      exact: true,
    }),
  });
  if (
    !(await setup.evaluate((element) => (element as HTMLDetailsElement).open))
  )
    await page
      .getByText("Chave e configuração do computador", { exact: true })
      .click();
  await page.route(
    "https://cdn.shopify.com/test-product.png**",
    async (route) => {
      if (new URL(route.request().url()).searchParams.get("width") === "160") {
        await route.fulfill({ status: 404 });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect x="20" y="18" width="60" height="70" rx="12" fill="#023661"/><circle cx="50" cy="44" r="15" fill="#db5227"/><text x="50" y="75" text-anchor="middle" fill="white" font-size="10">TESTE</text></svg>',
      });
    },
  );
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
        expectedRows: 26,
        connectorVersion: "1.1.0",
        metadataFields: [
          "ncm",
          "brand",
          "department",
          "observation",
          "blockedQuantity",
          "excludedAt",
        ],
        branches: [
          { code: "01", name: "Floresta" },
          { code: "03", name: "Iririú" },
          { code: "04", name: "América" },
        ],
      })
    ).status(),
  ).toBe(200);
  expect((await send({ action: "finish", id })).status()).toBe(409);
  await page.goto("/gestor/winthor/estoque-por-loja/");
  await expect(
    page.getByRole("heading", {
      name: hadSnapshot
        ? "Produtos por filial"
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
    attributes: {
      ncm: "39269090",
      brand: "Marca de teste",
      department: "Festas",
      observation: null,
      blockedQuantity: null,
      excludedAt: null,
    } as Record<string, string | null>,
    reserved: null,
  }));
  rows[0].name = "";
  rows[0].balance = null;
  const fullDescription = "Descrição WinThor de teste preservada. ".repeat(20);
  rows[1].name = fullDescription.trim();
  rows[1].balance = "0.1234567890123456789";
  rows[8].balance = "9".repeat(126);
  rows[0].attributes.observation = "FL";
  rows[1].attributes.blockedQuantity = "2";
  rows[2].attributes.excludedAt = "2026-01-01";
  const matrixRows = [
    ...rows,
    ...rows.map((row) => ({
      ...row,
      branch: "01",
      balance: row.product === "1" ? "0" : row.product === "2" ? "4.25" : "8",
      attributes: { ...row.attributes, blockedQuantity: null },
    })),
    ...rows
      .filter((row) => row.product !== "1")
      .map((row) => ({
        ...row,
        branch: "04",
        balance: row.product === "2" ? "-2" : "3",
        attributes: { ...row.attributes, blockedQuantity: null },
      })),
  ];
  expect(
    (await send({ action: "batch", id, batch: 0, rows: matrixRows })).status(),
  ).toBe(200);
  expect((await send({ action: "finish", id })).status()).toBe(200);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Produtos por filial", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("12,123456", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Descrições não informadas na origem:", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Descrição não informada na origem", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Saldos não informados na origem:", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("0,1234567890123456789", { exact: true }),
  ).toBeVisible();
  const missingRow = page.getByRole("row").filter({
    has: page.getByRole("button", {
      name: "Ver ficha do produto 1",
      exact: true,
    }),
  });
  await expect(
    missingRow.locator('td[data-label="Estoque · Iririú"]'),
  ).toContainText("Não informado");
  await expect(
    missingRow.locator('td[data-label="Estoque · Floresta"] strong'),
  ).toHaveText("0");
  await expect(
    missingRow.locator('td[data-label="Estoque · América"] strong'),
  ).toHaveText("Não importado");
  await expect(missingRow.locator("img")).toHaveAttribute(
    "src",
    /cdn\.shopify\.com\/test-product\.png/,
  );
  await expect(
    missingRow.getByText("Fora de linha", { exact: true }),
  ).toBeVisible();
  await expect
    .poll(() =>
      missingRow
        .locator("img")
        .evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect(missingRow.locator("img")).toHaveAttribute(
    "src",
    "https://cdn.shopify.com/test-product.png",
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: info.outputPath("winthor-table.png"),
    fullPage: false,
  });
  const product = page.getByRole("button", {
    name: "Ver ficha do produto 2",
    exact: true,
  });
  await product.click();
  const dialog = page.getByRole("dialog", {
    name: "Ficha do produto 2",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(fullDescription.trim());
  await expect(dialog).toContainText("39269090");
  await expect(
    dialog.getByText("Bloqueio informado", { exact: true }).first(),
  ).toBeVisible();
  await page.screenshot({
    path: info.outputPath("winthor-ficha.png"),
    fullPage: false,
  });
  const branchStocks = dialog.getByRole("heading", {
    name: "Estoque nas filiais importadas",
    exact: true,
  });
  await branchStocks.scrollIntoViewIfNeeded();
  await expect(branchStocks).toBeVisible();
  const dialogBounds = await dialog.boundingBox();
  expect(dialogBounds!.x).toBeGreaterThanOrEqual(0);
  expect(dialogBounds!.x + dialogBounds!.width).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
  await page.keyboard.press("Escape");
  await expect(product).toBeFocused();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
  const situations = page.getByRole("navigation", {
    name: "Filtrar situação cadastral",
    exact: true,
  });
  await situations.getByRole("link", { name: /Fora de linha/ }).click();
  await expect(page).toHaveURL(/situation=discontinued/);
  await expect(
    situations.getByRole("link", { name: /Fora de linha/ }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("table").getByText("Fora de linha", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Saldo\b/ }).click();
  await page.screenshot({
    path: info.outputPath("winthor-filtros.png"),
    fullPage: false,
  });
  await page
    .getByRole("button", { name: "Fechar filtro Saldo", exact: true })
    .click();
  await page
    .getByRole("link", { name: "Limpar consulta", exact: true })
    .click();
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

test("manutenção fica restrita ao administrador e perfis operacionais preservam suas consultas", async ({
  browser,
}) => {
  for (const role of ["gestor", "gerente_compras", "atendimento"]) {
    const context = await browser.newContext({
      baseURL: "http://127.0.0.1:3211",
    });
    try {
      await context.addCookies([
        JSON.parse(
          await readFile(
            new URL(`.session-${role}.json`, import.meta.url),
            "utf8",
          ),
        ),
      ]);
      const page = await context.newPage();
      await page.goto("/gestor/");
      await expect(
        page.getByRole("heading", { name: "Visão geral", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", {
          name: "Administração",
          exact: true,
          includeHidden: true,
        }),
      ).toHaveCount(0);
      await expect(
        page.locator('a[href="/gestor/sincronizacoes/"]'),
      ).toHaveCount(0);
      for (const route of [
        "/gestor/sincronizacoes/",
        "/gestor/administracao/winthor/",
        "/gestor/catalogos/imagens/",
      ]) {
        await page.goto(route);
        await expect(page).toHaveURL(/\/gestor\/$/);
      }
      for (const route of ["/api/admin/sync/", "/api/admin/sales/events/"]) {
        expect(
          (await context.request.get(`http://127.0.0.1:3211${route}`)).status(),
        ).toBe(403);
      }
      for (const route of [
        "/api/admin/sync/",
        "/api/admin/sales/events/",
        "/api/admin/sales/",
        "/api/admin/sales/transactions/",
        "/api/admin/winthor/connectors/",
      ]) {
        expect(
          (
            await context.request.post(`http://127.0.0.1:3211${route}`, {
              data: {},
            })
          ).status(),
        ).toBe(403);
      }
      if (role !== "atendimento") {
        await page.goto("/gestor/winthor/estoque-por-loja/");
        await expect(
          page.getByRole("heading", { name: "Estoque por loja", exact: true }),
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: /Gerar chave|Substituir chave/ }),
        ).toHaveCount(0);
        expect(
          (
            await context.request.get(
              "http://127.0.0.1:3211/api/admin/sales/transactions/?start=2026-11-01&end=2026-11-30",
            )
          ).status(),
        ).toBe(200);
      }
    } finally {
      await context.close();
    }
  }
});

test("administração reúne integrações e visual ERP mantém a paleta no sistema", async ({
  page,
}, info) => {
  await page.route("https://cdn.shopify.com/test-product.png**", (route) =>
    route.fulfill({ status: 404 }),
  );
  await page.goto("/gestor/administracao/winthor/");
  await expect(
    page.getByRole("heading", { name: "Integração WinThor", exact: true }),
  ).toBeVisible();
  const mobile = page.viewportSize()!.width <= 980;
  if (mobile)
    await page.getByRole("button", { name: "Abrir menu", exact: true }).click();
  const menu = page.locator("#workspace-routines");
  await expect(
    menu.getByRole("link", {
      name: "Rotina 7001: Sincronizações",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    menu.getByRole("link", {
      name: "Rotina 3005: Imagens do catálogo",
      exact: true,
    }),
  ).toBeVisible();
  if (mobile)
    await page
      .getByRole("button", { name: "Fechar menu", exact: true })
      .click();
  expect(
    await page
      .locator(".workspace-shell")
      .evaluate((el) =>
        getComputedStyle(el).getPropertyValue("--brand-blue").trim(),
      ),
  ).toBe("#2563eb");
  expect(
    await page
      .locator(".workspace-navigation")
      .evaluate((el) => getComputedStyle(el).backgroundColor),
  ).toBe("rgb(255, 255, 255)");
  expect(
    await page
      .locator(".workspace-shell")
      .evaluate((el) => getComputedStyle(el).colorScheme),
  ).toBe("light");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
  expect(
    (await page.locator(".erp-integration-banner > div").boundingBox())!.width,
  ).toBeGreaterThan(200);
  await page.screenshot({
    path: info.outputPath("administracao-winthor.png"),
    fullPage: true,
  });
  for (const [route, title, file] of [
    ["/gestor/", "Visão geral", "inicio-erp.png"],
    ["/gestor/produtos/", "Produtos", "produtos-erp.png"],
    [
      "/gestor/vendas/resumo/",
      "Visão geral comercial",
      "resumo-comercial-erp.png",
    ],
  ]) {
    await page.goto(route);
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
    ).toBe(true);
    if (route === "/gestor/produtos/") {
      const photo = page.locator(".admin-product-name img").first();
      await expect(photo).toHaveAttribute(
        "src",
        "/assets/images/brand/product-placeholder.svg",
      );
      await expect
        .poll(() =>
          photo.evaluate((img) => (img as HTMLImageElement).naturalWidth),
        )
        .toBeGreaterThan(0);
    }
    if (route === "/gestor/vendas/resumo/")
      await expect(page.locator(".shopify-performance")).toHaveAttribute(
        "aria-busy",
        "false",
      );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
    ).toBe(true);
    await page.screenshot({ path: info.outputPath(file), fullPage: false });
  }
});

test("nova navegação busca por código e gráficos preservam consulta por teclado e tabela", async ({
  page,
}, info) => {
  await page.goto("/gestor/");
  await page
    .getByRole("button", { name: "Buscar rotina no sistema", exact: true })
    .click();
  const routine = page.getByRole("textbox", {
    name: "Buscar rotina na gestão",
    exact: true,
  });
  await expect(routine).toBeFocused();
  await routine.fill("4002");
  await routine.press("Enter");
  await expect(page).toHaveURL(/winthor\/estoque-por-loja/);
  await expect(
    page.getByRole("heading", { name: "Estoque por loja", exact: true }),
  ).toBeVisible();
  await page.goto("/gestor/");
  if ((page.viewportSize()?.width || 0) > 980) {
    await page
      .getByRole("button", { name: "Recolher rotinas", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Produtos e catálogo", exact: true })
      .click();
    await expect(
      page.getByRole("link", {
        name: "Rotina 3001: Todos os produtos",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Recolher rotinas", exact: true }),
    ).toBeVisible();
  }
  const plot = page.getByRole("group", { name: /Valores por dia/ });
  await expect(plot).toBeVisible();
  await plot.focus();
  await page.keyboard.press("End");
  await expect(page.locator(".financial-trend-reading")).toContainText(
    /Sem dados|R\$/,
  );
  await page
    .getByRole("button", { name: "Colunas", exact: true })
    .first()
    .click();
  await page.getByText("Consultar dados do gráfico", { exact: true }).click();
  await expect(
    page.locator(".financial-trend .erp-chart-data table"),
  ).toBeVisible();
  await page.screenshot({
    path: info.outputPath("grafico-erp.png"),
    fullPage: false,
  });
});

test("contadores acompanham a busca e a paginação de oito produtos sem perder filtros", async ({
  page,
}) => {
  await page.goto("/gestor/produtos/?q=Produto+de+teste+00");
  const filters = page.getByRole("navigation", {
    name: "Filtrar produtos por estoque",
    exact: true,
  });
  await expect(
    filters.getByRole("link", { name: /^Todos\s+9$/ }),
  ).toBeVisible();
  await filters.getByRole("link", { name: /Não informado\s+9$/ }).click();
  await expect(page).toHaveURL(/stock=unknown/);
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(9);
  await page.getByRole("link", { name: "Página 2", exact: true }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page).toHaveURL(/stock=unknown/);
  await expect(page).toHaveURL(/q=Produto/);
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(2);
});

test("módulos claros mostram cada rotina e abrem o destino preservando o período", async ({
  page,
}, info) => {
  await page.goto(
    "/gestor/vendas/atendimento/?start=2026-11-01&end=2026-11-30",
    { waitUntil: "domcontentloaded" },
  );
  await expect(
    page.getByRole("heading", { name: "Pedidos", exact: true }),
  ).toBeVisible();
  const mobile = page.viewportSize()!.width <= 980;
  if (mobile)
    await page.getByRole("button", { name: "Abrir menu", exact: true }).click();
  const navigation = page.locator("#workspace-routines");
  await expect(
    navigation.getByRole("button", { name: "Vendas", exact: true }),
  ).toHaveAttribute("aria-expanded", "true");
  await expect(
    navigation.getByRole("link", {
      name: "Rotina 2003: Atendimento de pedidos",
      exact: true,
    }),
  ).toHaveAttribute("aria-current", "page");
  await navigation
    .getByRole("button", { name: "Financeiro", exact: true })
    .click();
  await expect(
    navigation.getByRole("button", { name: "Vendas", exact: true }),
  ).toHaveAttribute("aria-expanded", "false");
  for (const name of [
    "Rotina 2004: Recebimentos",
    "Rotina 2005: Estornos e reembolsos",
    "Rotina 2009: Movimentações",
  ])
    await expect(
      navigation.getByRole("link", { name, exact: true }),
    ).toBeVisible();
  await navigation
    .getByRole("link", {
      name: "Rotina 2005: Estornos e reembolsos",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(/vendas\/reembolsos/);
  await expect(page).toHaveURL(/start=2026-11-01/);
  await expect(page).toHaveURL(/end=2026-11-30/);
  await expect(page.locator(".workspace-header-code")).toHaveText("2005");
  if (mobile)
    await page.getByRole("button", { name: "Abrir menu", exact: true }).click();
  await expect(navigation.locator('a[aria-current="page"]')).toHaveCount(1);
  await expect(
    navigation.getByRole("link", {
      name: "Rotina 2005: Estornos e reembolsos",
      exact: true,
    }),
  ).toHaveAttribute("aria-current", "page");
  await page.screenshot({
    path: info.outputPath("modulos-tema-claro.png"),
    fullPage: false,
  });
});

test("gráficos circulares alternam rosca e pizza, mantêm proporções e navegam por teclado", async ({
  page,
}, info) => {
  await page.goto("/gestor/?secao=catalogo", { waitUntil: "domcontentloaded" });
  const chart = page.getByRole("group", {
    name: "Variantes nas categorias exibidas",
    exact: true,
  });
  await expect(
    chart.getByRole("button", { name: "Rosca", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(chart.locator(".erp-distribution-plot svg")).toBeVisible();
  const mix = (await page.locator(".workspace-mix-card").boundingBox())!,
    stock = (await page.locator(".workspace-stock-card").boundingBox())!;
  expect(mix.width).toBeGreaterThan(300);
  expect(stock.width).toBeGreaterThan(300);
  if (page.viewportSize()!.width > 980)
    expect(mix.x + mix.width).toBeLessThan(stock.x);
  else expect(mix.y + mix.height).toBeLessThan(stock.y);
  const figure = chart.getByRole("group", { name: /em rosca\. Use as setas/ });
  expect((await figure.boundingBox())!.width).toBeGreaterThan(200);
  await figure.focus();
  await page.keyboard.press("End");
  await expect(chart.locator(".erp-distribution-center")).toContainText(
    "16,7%",
  );
  await chart.screenshot({
    path: info.outputPath("graficos-rosca.png"),
  });
  await chart.getByRole("button", { name: "Pizza", exact: true }).click();
  await expect(
    chart.getByRole("button", { name: "Pizza", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    chart.getByRole("group", { name: /em pizza\. Use as setas/ }),
  ).toBeVisible();
  await chart.getByText("Ver valores por grupo", { exact: true }).click();
  await expect(chart.getByRole("table").getByRole("row")).toHaveCount(7);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await chart.screenshot({
    path: info.outputPath("graficos-pizza.png"),
  });
});

test("círculos de conversão mostram cada etapa em relação às sessões sem somar os percentuais", async ({
  page,
}, info) => {
  const row = {
    sessions: 1000,
    sessions_with_cart_additions: 300,
    sessions_that_reached_checkout: 400,
    sessions_that_completed_checkout: 20,
  };
  await page.route("**/api/admin/analytics/**", async (route) => {
    if (
      new URL(route.request().url()).searchParams.get("report") !==
      "conversion-funnel"
    )
      return route.continue();
    await route.fulfill({
      json: {
        id: "conversion-funnel",
        currency: "BRL",
        timezone: "America/Sao_Paulo",
        window: {
          start: "2026-11-01",
          end: "2026-11-30",
          previousStart: "2026-10-02",
          previousEnd: "2026-10-31",
        },
        table: { columns: [], rows: [row] },
        totals: { columns: [], rows: [row] },
        previousTotals: null,
        comparisonAvailable: false,
        generatedAt: "2026-12-09T12:00:00Z",
      },
    });
  });
  await page.goto("/gestor/analises/?relatorio=conversion-funnel", {
    waitUntil: "domcontentloaded",
  });
  const journey = page.getByRole("group", {
    name: "Funil de conversão das sessões",
    exact: true,
  });
  await expect(journey.getByRole("img")).toHaveCount(4);
  await expect(
    journey.getByRole("img", {
      name: "Chegaram ao checkout: 40%",
      exact: true,
    }),
  ).toBeVisible();
  const checkout = journey
    .getByRole("button")
    .filter({ hasText: "Chegaram ao checkout" });
  await checkout.click();
  await expect(checkout).toHaveAttribute("aria-pressed", "true");
  await expect(journey.getByRole("status")).toContainText("40% das sessões");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await journey.screenshot({ path: info.outputPath("graficos-conversao.png") });
});
