import { createHash } from "node:crypto";
import type { SqlClient } from "./catalog-repository.ts";
export async function applyMigration(
  db: SqlClient,
  version: string,
  sql: string,
) {
  const checksum = createHash("sha256")
    .update(sql.replace(/\r\n?/g, "\n").trim())
    .digest("hex");
  await db.query("BEGIN");
  try {
    await db.query("SELECT pg_advisory_xact_lock(81643000)");
    await db.query(
      `CREATE TABLE IF NOT EXISTS pitterpan_schema_migrations(version text PRIMARY KEY,checksum text NOT NULL,applied_at timestamptz NOT NULL DEFAULT now())`,
    );
    const old = await db.query<{ checksum: string }>(
      "SELECT checksum FROM pitterpan_schema_migrations WHERE version=$1",
      [version],
    );
    if (old.rows[0] && old.rows[0].checksum !== checksum)
      throw new Error(
        `A migração ${version} foi alterada depois de aplicada. Crie uma nova versão.`,
      );
    if (!old.rows.length) {
      await db.query(sql);
      await db.query(
        "INSERT INTO pitterpan_schema_migrations(version,checksum) VALUES($1,$2)",
        [version, checksum],
      );
    }
    await db.query("COMMIT");
    return !old.rows.length;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}
export async function requireTables(db: SqlClient, tables: string[]) {
  const result = await db.query<{ ready: boolean }>(
    "SELECT bool_and(to_regclass(name) IS NOT NULL) AS ready FROM unnest($1::text[]) AS x(name)",
    [tables],
  );
  if (!result.rows[0]?.ready)
    throw new Error(
      "Estrutura indisponível. Execute a migração do banco antes de usar esta área.",
    );
}
