import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import {
  createConnector,
  revokeConnector,
  ingestStock,
  readWinthorStock,
  productPhotos,
} from "../src/shared/server/winthor/repository.ts";
import {
  stockMessage,
  stockQuantity,
  productFlags,
} from "../src/shared/server/winthor/contract.ts";
import {
  quantity,
  normalizeRow,
  schemaColumns,
  stockQuery,
  postStock,
  stockBatches,
  availableProductFields,
} from "../connectors/winthor/core.mjs";
import { applyMigration } from "../src/shared/server/database/migrations.ts";
const exactQuantitiesSql = () =>
  readFile(
    new URL(
      "../src/shared/server/database/migrations/2026-12-09-winthor-exact-quantities.sql",
      import.meta.url,
    ),
    "utf8",
  );
const row = {
  branch: "3",
  product: "100",
  name: "Produto sintético",
  barcode: "07890001",
  unit: "UN",
  balance: "125.123456",
  reserved: null,
};
async function fixture(exactQuantities = true) {
  const db = new PGlite();
  await db.exec("CREATE TABLE pitterpan_admin_events(actor text,action text)");
  await db.exec(
    await readFile(
      new URL(
        "../src/shared/server/database/migrations/2026-12-08-winthor-stock.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  if (exactQuantities) await db.exec(await exactQuantitiesSql());
  await db.exec(
    await readFile(
      new URL(
        "../src/shared/server/database/migrations/2026-12-09-winthor-product-details.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  const connector = await createConnector(
    db,
    "Computador de teste",
    "teste@example.test",
  );
  return { db, ...connector };
}
const start = (
  id: string,
  expectedRows = 1,
  observedAt = new Date(Date.now() - 2000).toISOString(),
) => ({
  action: "start" as const,
  id,
  observedAt,
  expectedRows,
  branches: [{ code: "3", name: "Loja de teste" }],
});
test("estoque publica somente cargas completas, preserva decimais e torna reenvios idempotentes", async () => {
  const { db, token } = await fixture();
  try {
    const id = randomUUID(),
      message = start(id);
    await ingestStock(db, token, message);
    await ingestStock(db, token, message);
    await assert.rejects(() =>
      ingestStock(db, token, { action: "finish", id }),
    );
    assert.equal((await readWinthorStock(db)).snapshot, null);
    const batch = { action: "batch" as const, id, batch: 0, rows: [row] };
    await ingestStock(db, token, batch);
    await ingestStock(db, token, batch);
    await assert.rejects(() =>
      ingestStock(db, token, { ...batch, rows: [{ ...row, balance: "99" }] }),
    );
    await ingestStock(db, token, { action: "finish", id });
    await ingestStock(db, token, { action: "finish", id });
    const result = await readWinthorStock(db);
    assert.equal(result.total, 1);
    assert.equal(result.rows[0].balance, "125.123456");
    assert.equal(result.rows[0].reserved, null);
    assert.equal(result.rows[0].barcode, "07890001");
    const partial = randomUUID();
    await ingestStock(db, token, start(partial, 2, new Date().toISOString()));
    await ingestStock(db, token, {
      action: "batch",
      id: partial,
      batch: 0,
      rows: [{ ...row, balance: "999" }],
    });
    await assert.rejects(() =>
      ingestStock(db, token, { action: "finish", id: partial }),
    );
    assert.equal((await readWinthorStock(db)).rows[0].balance, "125.123456");
    await ingestStock(db, token, { action: "abort", id: partial });
    assert.equal(
      (
        await db.query<{ n: string }>(
          "SELECT count(*) n FROM pitterpan_winthor_stock WHERE import_id=$1",
          [partial],
        )
      ).rows[0].n,
      0,
    );
  } finally {
    await db.close();
  }
});
test("chave revogada, carga fora de ordem, duplicatas e filiais não selecionadas são recusadas", async () => {
  const { db, token } = await fixture();
  try {
    const id = randomUUID();
    await ingestStock(db, token, start(id, 3));
    await assert.rejects(() =>
      ingestStock(db, "a".repeat(64), { action: "health", health: "online" }),
    );
    await assert.rejects(() =>
      ingestStock(db, token, { action: "batch", id, batch: 1, rows: [row] }),
    );
    await assert.rejects(() =>
      ingestStock(db, token, {
        action: "batch",
        id,
        batch: 0,
        rows: [{ ...row, branch: "99" }],
      }),
    );
    await assert.rejects(() =>
      ingestStock(db, token, {
        action: "batch",
        id,
        batch: 0,
        rows: [row, row],
      }),
    );
    await ingestStock(db, token, {
      action: "batch",
      id,
      batch: 0,
      rows: [row],
    });
    await assert.rejects(() =>
      ingestStock(db, token, { action: "batch", id, batch: 1, rows: [row] }),
    );
    const next = await createConnector(
      db,
      "Novo computador",
      "admin@example.test",
    );
    await assert.rejects(() =>
      ingestStock(db, token, { action: "health", health: "online" }),
    );
    await ingestStock(db, next.token, { action: "health", health: "online" });
    await revokeConnector(db, "admin@example.test");
    await assert.rejects(() =>
      ingestStock(db, next.token, { action: "health", health: "online" }),
    );
    assert.equal((await readWinthorStock(db)).snapshot, null);
  } finally {
    await db.close();
  }
});
test("contrato não aceita lotes vazios, saldos aproximados ou dados fora do limite", () => {
  assert.equal(
    stockMessage.safeParse({
      action: "start",
      id: randomUUID(),
      observedAt: new Date().toISOString(),
      expectedRows: 0,
      branches: [],
    }).success,
    false,
  );
  for (const balance of [
    NaN,
    12.3,
    "1e8",
    "1,234",
    "NaN",
    "Infinity",
    "1".repeat(127),
  ])
    assert.equal(
      stockMessage.safeParse({
        action: "batch",
        id: randomUUID(),
        batch: 0,
        rows: [{ ...row, balance }],
      }).success,
      false,
    );
  assert.equal(
    stockQuantity("999999999999999.123456"),
    "999.999.999.999.999,123456",
  );
  assert.equal(stockQuantity("-1.500000"), "-1,5");
  assert.equal(stockQuantity(null), "Não informado");
  assert.equal(quantity(null), null);
  assert.equal(quantity("-.500000"), "-0.5");
  assert.equal(
    normalizeRow({
      BRANCH: "03",
      PRODUCT: "100",
      NAME: "Teste",
      BARCODE: "0123",
      BALANCE: "1",
      RESERVED: null,
    }).branch,
    "03",
  );
  assert.throws(() => schemaColumns([]));
  const columns = schemaColumns(
    [
      "PCEST.CODFILIAL",
      "PCEST.CODPROD",
      "PCEST.QTESTGER",
      "PCPRODUT.CODPROD",
      "PCPRODUT.DESCRICAO",
    ].map((value) => {
      const [TABLE_NAME, COLUMN_NAME] = value.split(".");
      return { TABLE_NAME, COLUMN_NAME };
    }),
  );
  const sql = stockQuery("LOJA", columns, [{ code: "03", name: "Teste" }]);
  assert.match(sql, /:branch0/);
  assert.match(sql, /NULL AS RESERVED/);
  assert.doesNotMatch(sql, /INSERT|UPDATE|DELETE|FOR UPDATE/i);
  assert.throws(() =>
    stockQuery("LOJA; DROP TABLE PCEST", columns, [
      { code: "3", name: "Teste" },
    ]),
  );
});
test("envio repete apenas mensagens idempotentes e nunca segue redirects com a chave", async () => {
  let attempts = 0;
  await postStock(
    "b".repeat(64),
    { action: "health", health: "online" },
    async (_url: string, options: RequestInit) => {
      attempts++;
      assert.equal(options.redirect, "error");
      return new Response(
        JSON.stringify(attempts === 1 ? {} : { accepted: true }),
        { status: attempts === 1 ? 503 : 200 },
      );
    },
    async () => {},
  );
  assert.equal(attempts, 2);
  attempts = 0;
  await assert.rejects(() =>
    postStock(
      "b".repeat(64),
      { action: "health", health: "online" },
      async () => {
        attempts++;
        return new Response(JSON.stringify({ error: "Revogada" }), {
          status: 401,
        });
      },
      async () => {},
    ),
  );
  assert.equal(attempts, 1);
});

test("descrição ausente não elimina saldo; descrições longas são preservadas na carga completa", async () => {
  const { db, token } = await fixture();
  try {
    const id = randomUUID();
    const names = [null, "   ", "🟦 Confeitaria ".repeat(400), "Com descrição"];
    const rows = names.map((NAME, i) =>
      normalizeRow({
        BRANCH: "3",
        PRODUCT: String(i + 1),
        NAME,
        BARCODE: "000789",
        UNIT: "UN",
        BALANCE: "-12.123456",
        RESERVED: "0.500000",
      }),
    );
    assert.equal(rows[0].name, "");
    assert.equal(rows[1].name, "");
    assert.equal(rows[2].name, names[2]?.trim());
    await ingestStock(db, token, start(id, rows.length));
    const batch = stockMessage.parse({ action: "batch", id, batch: 0, rows });
    await ingestStock(db, token, batch);
    assert.equal((await readWinthorStock(db)).snapshot, null);
    await ingestStock(db, token, { action: "finish", id });
    const result = await readWinthorStock(db);
    assert.equal(result.total, 4);
    assert.equal(result.snapshot?.missing_descriptions, 2);
    for (const expected of rows) {
      const saved = result.rows.find(
        (r) => r.product_code === expected.product,
      );
      assert.equal(saved?.name, expected.name);
      assert.equal(saved?.balance, "-12.123456");
      assert.equal(saved?.reserved, "0.5");
      assert.equal(saved?.barcode, "000789");
    }
    assert.equal((await readWinthorStock(db, "000789")).total, 4);
  } finally {
    await db.close();
  }
});

test("lotes preservam UTF-8 e respeitam o limite HTTP sem cortar descrições", () => {
  const id = randomUUID();
  const rows = Array.from({ length: 501 }, (_, i) =>
    normalizeRow({
      BRANCH: "03",
      PRODUCT: String(i + 1),
      NAME:
        i % 2
          ? "🟦".repeat(16000)
          : 'Descrição com "aspas" e\nquebras '.repeat(500),
      BALANCE: "123.123456",
      RESERVED: null,
    }),
  );
  const batches = stockBatches(rows);
  assert.ok(batches.length > 2);
  assert.deepEqual(batches.flat(), rows);
  for (const [index, chunk] of batches.entries()) {
    const message = { action: "batch", id, batch: 401 + index, rows: chunk };
    assert.ok(Buffer.byteLength(JSON.stringify(message), "utf8") < 700000);
    assert.ok(chunk.length > 0 && chunk.length <= 500);
    assert.equal(stockMessage.safeParse(message).success, true);
  }
  const small = Array.from({ length: 501 }, (_, i) => ({
    ...rows[0],
    product: String(i),
    name: "Teste",
  }));
  assert.deepEqual(
    stockBatches(small).map((batch) => batch.length),
    [500, 1],
  );
  assert.deepEqual(stockBatches([]), []);
});

test("metadados incompletos não afrouxam validação dos códigos, saldos e limites", () => {
  const source = {
    BRANCH: "03",
    PRODUCT: "32555",
    NAME: null,
    BALANCE: "1",
    RESERVED: null,
  };
  for (const BALANCE of [undefined, NaN, 1.23, "1,23", "1e126"])
    assert.throws(
      () => normalizeRow({ ...source, BALANCE }),
      /Filial 03, produto 32555: QTESTGER: Quantidade/,
    );
  assert.throws(() => normalizeRow({ ...source, PRODUCT: "" }), /Codigo/);
  assert.throws(
    () => normalizeRow({ ...source, NAME: "a".repeat(32768) }),
    /Filial 03, produto 32555: descricao/,
  );
  assert.equal(
    stockMessage.safeParse({
      action: "batch",
      id: randomUUID(),
      batch: 0,
      rows: [{ ...row, name: "a".repeat(32768) }],
    }).success,
    false,
  );
  assert.equal(
    stockMessage.safeParse({
      action: "batch",
      id: randomUUID(),
      batch: 200000,
      rows: [row],
    }).success,
    false,
  );
});

test("quantidades Oracle são expandidas como texto exato sem arredondar ou substituir ausência por zero", () => {
  const samples = new Map([
    [
      "1.1234567890123456789012345678901234567",
      "1.1234567890123456789012345678901234567",
    ],
    ["-1.234567890123456789E-20", "-0.00000000000000000001234567890123456789"],
    [".00000000000001", "0.00000000000001"],
    ["1.23e+8", "123000000"],
    ["+000001.230000", "1.23"],
    ["-0.0000E-10", "0"],
    ["1E-130", "0." + "0".repeat(129) + "1"],
    ["9.99E+125", "999" + "0".repeat(123)],
  ]);
  for (const [source, expected] of samples) {
    assert.equal(quantity(source), expected);
    assert.equal(
      stockMessage.safeParse({
        action: "batch",
        id: randomUUID(),
        batch: 0,
        rows: [{ ...row, balance: expected }],
      }).success,
      true,
    );
  }
  assert.equal(quantity(null), null);
  assert.equal(quantity("0"), "0");
  for (const value of [
    undefined,
    "",
    " ",
    12.123456789,
    "NaN",
    "Infinity",
    "1e126",
    "1e-131",
    "1,2",
    "1.2.3",
    "1e999999",
  ])
    assert.throws(() => quantity(value));
  assert.throws(
    () =>
      normalizeRow({
        BRANCH: "4",
        PRODUCT: "996",
        NAME: "Teste",
        BALANCE: "0",
        RESERVED: "valor-invalido",
      }),
    /Filial 4, produto 996: QTRESERV/,
  );
});

test("PostgreSQL preserva casas adicionais, extremos e saldos nulos em uma carga completa", async () => {
  const { db, token } = await fixture();
  try {
    const id = randomUUID();
    const values = [
      null,
      "0",
      "0.12345678901234567890123456789012345678",
      "-1.23E-20",
      "9.99E125",
      "1E-130",
    ];
    const rows = values.map((BALANCE, i) =>
      normalizeRow({
        BRANCH: "3",
        PRODUCT: String(i + 1),
        NAME: "Produto teste",
        BALANCE,
        RESERVED: BALANCE,
      }),
    );
    await ingestStock(db, token, start(id, rows.length));
    await ingestStock(
      db,
      token,
      stockMessage.parse({ action: "batch", id, batch: 0, rows }),
    );
    await ingestStock(db, token, { action: "finish", id });
    const result = await readWinthorStock(db);
    assert.equal(result.total, rows.length);
    assert.equal(result.snapshot?.missing_balances, 1);
    for (const expected of rows) {
      const saved = result.rows.find(
        (r) => r.product_code === expected.product,
      );
      assert.equal(saved?.balance, expected.balance);
      assert.equal(saved?.reserved, expected.reserved);
    }
    assert.equal(
      stockQuantity(result.rows.find((r) => r.product_code === "1")!.balance),
      "Não informado",
    );
    assert.equal(
      stockQuantity(result.rows.find((r) => r.product_code === "2")!.balance),
      "0",
    );
  } finally {
    await db.close();
  }
});

test("migração de quantidades mantém a leitura anterior e só altera o PostgreSQL da gestão", async () => {
  const { db, token } = await fixture(false);
  try {
    const id = randomUUID();
    await ingestStock(db, token, start(id));
    await ingestStock(db, token, {
      action: "batch",
      id,
      batch: 0,
      rows: [row],
    });
    await ingestStock(db, token, { action: "finish", id });
    const sql = await exactQuantitiesSql();
    assert.equal(
      await applyMigration(db, "winthor-quantities-test", sql),
      true,
    );
    assert.equal(
      await applyMigration(db, "winthor-quantities-test", sql),
      false,
    );
    assert.equal((await readWinthorStock(db)).rows[0].balance, row.balance);
    assert.equal((await readWinthorStock(db)).snapshot?.id, id);
    assert.equal(
      (
        await db.query<{ is_nullable: string; numeric_scale: number | null }>(
          "SELECT is_nullable,numeric_scale FROM information_schema.columns WHERE table_name='pitterpan_winthor_stock' AND column_name='balance'",
        )
      ).rows[0].is_nullable,
      "YES",
    );
    assert.equal(
      (
        await db.query<{ numeric_scale: number | null }>(
          "SELECT numeric_scale FROM information_schema.columns WHERE table_name='pitterpan_winthor_stock' AND column_name='balance'",
        )
      ).rows[0].numeric_scale,
      null,
    );
  } finally {
    await db.close();
  }
});

test("cadastro opcional mantém NCM e estados independentes sem exigir colunas inexistentes", () => {
  const source = normalizeRow({
    BRANCH: "3",
    PRODUCT: "100",
    NAME: "Teste",
    BALANCE: "0",
    RESERVED: null,
    NCM: "01012100",
    REFERENCE: "FAB-001",
    OBSERVATION: "FL",
    BLOCKED_FLAG: "S",
    BLOCKED_QUANTITY: ".00000000001",
    BRAND: "Marca da origem",
    EXCLUDED_AT: "2026-12-01",
  });
  const parsed = stockMessage.parse({
    action: "batch",
    id: randomUUID(),
    batch: 0,
    rows: [source],
  });
  if (parsed.action !== "batch") throw new Error("Lote esperado");
  assert.equal(parsed.rows[0].attributes?.ncm, "01012100");
  assert.equal(parsed.rows[0].attributes?.reference, "FAB-001");
  assert.deepEqual(productFlags(source.attributes), {
    discontinued: true,
    blocked: true,
    excluded: true,
  });
  const found = new Set([
    "PCPRODUT.NBM",
    "PCPRODUT.CODMARCA",
    "PCMARCA.CODMARCA",
    "PCMARCA.MARCA",
    "PCEST.QTBLOQUEADA",
  ]);
  assert.deepEqual(availableProductFields(found), [
    "ncm",
    "brandCode",
    "brand",
    "blockedQuantity",
  ]);
  const sql = stockQuery("LOJA", found, [{ code: "3", name: "Teste" }]);
  assert.match(sql, /p\.NBM AS "NCM"/);
  assert.match(sql, /COUNT\(\*\)=1/);
  assert.match(sql, /NULL AS "SUPPLIER"/);
  assert.doesNotMatch(
    sql,
    /FROM LOJA.PCFORNEC|INSERT|UPDATE|DELETE|FOR UPDATE/i,
  );
});

test("filtros mantêm fora de linha e bloqueados, contam códigos distintos e comparam filiais", async () => {
  const { db, token } = await fixture();
  try {
    const id = randomUUID();
    await ingestStock(db, token, {
      ...start(id, 4),
      connectorVersion: "1.1.0",
      metadataFields: ["ncm", "observation", "blockedQuantity"],
      branches: [
        { code: "3", name: "Loja A" },
        { code: "4", name: "Loja B" },
      ],
    });
    const rows = [
      {
        ...row,
        product: "1",
        balance: "1",
        attributes: { ncm: "01012100", observation: "FL" },
      },
      {
        ...row,
        product: "1",
        branch: "4",
        balance: "0",
        attributes: { ncm: "01012100", observation: "FL" },
      },
      {
        ...row,
        product: "2",
        balance: "-1",
        attributes: { blockedQuantity: "2" },
      },
      { ...row, product: "3", balance: null, attributes: {} },
    ];
    await ingestStock(
      db,
      token,
      stockMessage.parse({ action: "batch", id, batch: 0, rows }),
    );
    await ingestStock(db, token, { action: "finish", id });
    const all = await readWinthorStock(db);
    assert.equal(all.total, 4);
    assert.equal(all.visibleProducts, 3);
    assert.equal(all.rows.length, 3);
    assert.equal(all.summary?.discontinued_products, 1);
    const shared = all.rows.find((row) => row.product_code === "1")!;
    assert.deepEqual(
      shared.positions.map((position) => position.balance),
      ["1", "0"],
    );
    assert.equal(all.summary?.products, 3);
    assert.equal(all.summary?.discontinued, 2);
    assert.equal(all.summary?.blocked, 1);
    assert.equal(all.summary?.unknown, 1);
    assert.equal(all.summary?.negative, 1);
    assert.equal(all.snapshot?.connector_version, "1.1.0");
    assert.equal(
      all.rows.find((r) => r.product_code === "1")?.positions.length,
      2,
    );
    assert.equal((await readWinthorStock(db, "01012100")).total, 2);
    assert.equal((await readWinthorStock(db, "0101.21.00")).total, 2);
    assert.equal(
      (await readWinthorStock(db, "", "", 1, { situation: "discontinued" }))
        .total,
      2,
    );
    assert.equal(
      (await readWinthorStock(db, "", "", 1, { situation: "blocked" })).rows[0]
        .product_code,
      "2",
    );
    assert.equal(
      (await readWinthorStock(db, "", "", 1, { stock: "unknown" })).total,
      1,
    );
    assert.equal(
      (
        await readWinthorStock(db, "", "4", 1, {
          stock: "zero",
          situation: "discontinued",
        })
      ).total,
      1,
    );
  } finally {
    await db.close();
  }
});

test("fotos usam SKU exato único da publicação ativa e recusam ambiguidades ou URLs externas", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "CREATE TABLE catalog_state(singleton boolean,active_import text); CREATE TABLE catalog_items(import_id text,sku text,variant_id text,image_url text,updated_at text); INSERT INTO catalog_state VALUES(true,'active');",
    );
    for (const [version, sku, variant, url] of [
      ["active", "100", "1", "https://cdn.shopify.com/one.png"],
      ["retired", "100", "2", "https://cdn.shopify.com/old.png"],
      ["active", "101", "3", "https://cdn.shopify.com/a.png"],
      ["active", "101", "4", null],
      ["active", "102", "5", "https://example.test/image.png"],
      ["active", "00103", "6", "https://cdn.shopify.com/wrong.png"],
    ])
      await db.query("INSERT INTO catalog_items VALUES($1,$2,$3,$4,'v1')", [
        version,
        sku,
        variant,
        url,
      ]);
    const photos = await productPhotos(db, ["100", "101", "102", "103"]);
    assert.equal(photos.get("100")?.status, "matched");
    assert.equal(photos.get("100")!.src, "https://cdn.shopify.com/one.png");
    assert.equal(photos.get("101")?.status, "ambiguous");
    assert.equal(photos.get("101")?.src, null);
    assert.equal(photos.has("102"), false);
    assert.equal(photos.has("103"), false);
  } finally {
    await db.close();
  }
});
