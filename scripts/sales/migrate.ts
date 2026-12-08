import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { database } from "../../src/shared/server/database/client.ts";
import { applyMigration } from "../../src/shared/server/database/migrations.ts";
if (existsSync(".env")) process.loadEnvFile(".env");
const pool = database();
const connection = await pool.connect();
try {
  await applyMigration(
    connection,
    "2026-12-08-sales-ledger-v1",
    await readFile(
      new URL(
        "../../src/shared/server/database/migrations/2026-12-08-sales-ledger.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  console.log(
    "Estrutura exclusiva de vendas criada/verificada. Catálogos existentes preservados.",
  );
} finally {
  connection.release();
  await pool.end();
}
