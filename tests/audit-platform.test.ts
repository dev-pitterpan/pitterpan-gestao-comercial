import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import {
  applyMigration,
  requireTables,
} from "../src/shared/server/database/migrations.ts";
import { agendaSchema } from "../src/shared/server/agenda/schema.ts";
import { jobSchema } from "../src/shared/server/sync/jobs.ts";
import {
  readWorkspace,
  searchSuppliers,
} from "../src/shared/server/agenda/repository.ts";
import { readCatalogQuality } from "../src/shared/server/admin/catalog-quality.ts";
import {
  retentionPlan,
  pruneCatalogPayloads,
} from "../src/shared/server/database/retention.ts";
// node-postgres uses the simple protocol for a parameterless SQL batch;
// PGlite exposes that same behavior through exec rather than query.
function migrationClient(db: PGlite) {
  return {
    query: async <R extends Record<string, unknown> = Record<string, unknown>>(
      sql: string,
      values?: unknown[],
    ) => {
      if (values?.length || !sql.includes(";")) return db.query<R>(sql, values);
      const results = await db.exec(sql);
      return { rows: (results.at(-1)?.rows || []) as R[] };
    },
  };
}
test("migração é transacional, versionada e somente a preparação executa DDL", async () => {
  const db = new PGlite();
  try {
    await assert.rejects(() => requireTables(db, ["audit_sample"]));
    assert.equal(
      await applyMigration(
        migrationClient(db),
        "test-1",
        "CREATE TABLE audit_sample(id int PRIMARY KEY);",
      ),
      true,
    );
    assert.equal(
      await applyMigration(
        migrationClient(db),
        "test-1",
        "CREATE TABLE audit_sample(id int PRIMARY KEY);",
      ),
      false,
    );
    await requireTables(db, ["audit_sample"]);
    await assert.rejects(() =>
      applyMigration(migrationClient(db), "test-1", "DROP TABLE audit_sample;"),
    );
    await assert.rejects(() =>
      applyMigration(
        migrationClient(db),
        "test-2",
        "CREATE TABLE rolled_back(id int); SELECT invalid_column;",
      ),
    );
    assert.equal(
      (
        await db.query<{ table_name: string | null }>(
          "SELECT to_regclass('rolled_back') AS table_name",
        )
      ).rows[0].table_name,
      null,
    );
  } finally {
    await db.close();
  }
});
test("agenda busca e pagina no servidor além da página carregada, mantendo fornecedor relacionado", async () => {
  const db = new PGlite();
  try {
    await db.exec(agendaSchema);
    await db.exec(`INSERT INTO pitterpan_suppliers(id,code,name) SELECT md5(n::text)::uuid,n::text,'Fornecedor '||lpad(n::text,3,'0') FROM generate_series(1,26) n;
      INSERT INTO pitterpan_supplier_notes(id,supplier_id,title,body,owner,updated_at)
      SELECT md5(('note'||n)::text)::uuid,md5('26')::uuid,'Nota '||n,'Texto para busca '||n,'fixture',now()-n*interval '1 minute' FROM generate_series(1,55) n;`);
    const first = await readWorkspace(
      db,
      "2026-12-01T00:00:00-03:00",
      "2027-01-01T00:00:00-03:00",
    );
    assert.equal(first.suppliers.length, 10);
    assert.equal(first.paging.suppliers.total, 26);
    assert.equal(first.notes.length, 20);
    assert.equal(first.relatedSuppliers[0].code, "26");
    const last = await readWorkspace(
      db,
      "2026-12-01T00:00:00-03:00",
      "2027-01-01T00:00:00-03:00",
      { supplierPage: 3, notePage: 3 },
    );
    assert.equal(last.suppliers.length, 6);
    assert.equal(last.notes.length, 15);
    const searched = await readWorkspace(
      db,
      "2026-12-01T00:00:00-03:00",
      "2027-01-01T00:00:00-03:00",
      { noteSearch: "Texto para busca 55" },
    );
    assert.equal(searched.notes.length, 1);
    assert.equal(searched.notes[0].title, "Nota 55");
    assert.equal((await searchSuppliers(db, "Fornecedor 026"))[0].code, "26");
    await db.query(
      "UPDATE pitterpan_suppliers SET name='Fábrica Árvore' WHERE code='26'",
    );
    assert.equal((await searchSuppliers(db, "fabrica arvore"))[0].code, "26");
  } finally {
    await db.close();
  }
});
test("qualidade revisa snapshot inteiro; retenção preserva ativo, versões recentes e metadados", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      await readFile(
        new URL("../src/shared/server/database/schema.sql", import.meta.url),
        "utf8",
      ),
    );
    await db.exec(jobSchema);
    const versions = Array.from(
      { length: 6 },
      (_, i) => `00000000-0000-4000-8000-00000000000${i + 1}`,
    );
    for (let i = 0; i < versions.length; i++) {
      await db.query(
        `INSERT INTO catalog_imports(id,status,store_domain,completed_at) VALUES($1,$2,'fixture.myshopify.com',now()-($3::int*interval '1 day'))`,
        [versions[i], i === 0 ? "active" : "retired", i * 100],
      );
      await db.query(
        `INSERT INTO catalog_items(import_id,id,variant_id,product_id,name,sku,category,vendor,description,image_url,site_url,search_text,updated_at,price,currency)
        VALUES($1,'v1','1','gid://shopify/Product/1','Produto','SAME','Sem categoria','','',NULL,'','','',0,'BRL')`,
        [versions[i]],
      );
    }
    await db.query(
      "UPDATE catalog_state SET active_import=$1 WHERE singleton",
      [versions[0]],
    );
    await db.query(
      `INSERT INTO catalog_items SELECT import_id,'v2','2',product_id,'Outra variante',description,category,vendor,image_url,site_url,collections,tags,images,search_text,updated_at,inventory_quantity,price,compare_at_price,currency,sku FROM catalog_items WHERE import_id=$1`,
      [versions[0]],
    );
    await db.query(
      "INSERT INTO catalog_raw(import_id,line,data) VALUES($1,1,$2::jsonb)",
      [
        versions[0],
        JSON.stringify({
          id: "gid://shopify/Product/1",
          descriptionHtml: '<p data-message-id="fixture">Texto</p>',
        }),
      ],
    );
    const quality = await readCatalogQuality(db, "", "duplicate");
    assert.equal(quality.total, 2);
    assert.equal(quality.summary.missing_images, "2");
    assert.equal(quality.snapshot!.html_checked, true);
    assert.ok(quality.rows[0].issues.includes("html"));
    const plan = await retentionPlan(db);
    assert.equal(plan.length, 2);
    assert.ok(plan.every((row) => row.id !== versions[0]));
    await pruneCatalogPayloads(db);
    assert.equal(
      (
        await db.query<{ n: number }>(
          "SELECT count(*)::int AS n FROM catalog_imports",
        )
      ).rows[0].n,
      6,
    );
    assert.equal((await readCatalogQuality(db)).summary.variants, "2");
    assert.equal((await retentionPlan(db)).length, 0);
  } finally {
    await db.close();
  }
});

test("migrações de produção congeladas preparam uma instalação nova e são idempotentes", async () => {
  const db = new PGlite();
  try {
    for (const [version, file] of [
      ["2026-12-08-platform-v1", "2026-12-08-platform.sql"],
      ["2026-12-08-sales-ledger-v1", "2026-12-08-sales-ledger.sql"],
      ["2026-12-08-winthor-stock-v1", "2026-12-08-winthor-stock.sql"],
      [
        "2026-12-09-winthor-product-details-v1",
        "2026-12-09-winthor-product-details.sql",
      ],
      [
        "2026-12-09-winthor-exact-quantities-v1",
        "2026-12-09-winthor-exact-quantities.sql",
      ],
    ]) {
      const sql = await readFile(
        new URL(
          "../src/shared/server/database/migrations/" + file,
          import.meta.url,
        ),
        "utf8",
      );
      assert.equal(
        await applyMigration(migrationClient(db), version, sql),
        true,
      );
      assert.equal(
        await applyMigration(migrationClient(db), version, sql),
        false,
      );
      assert.equal(
        await applyMigration(
          migrationClient(db),
          version,
          sql.replace(/\n/g, "\r\n"),
        ),
        false,
      );
    }
    await requireTables(db, [
      "pitterpan_sales_transactions",
      "pitterpan_suppliers",
      "pitterpan_sync_jobs",
      "pitterpan_catalog_images",
      "pitterpan_winthor_stock",
    ]);
    assert.equal(
      (
        await db.query<{ n: number }>(
          "SELECT count(*)::int AS n FROM pitterpan_schema_migrations",
        )
      ).rows[0].n,
      5,
    );
  } finally {
    await db.close();
  }
});
