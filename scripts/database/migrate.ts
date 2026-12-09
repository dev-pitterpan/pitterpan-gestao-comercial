import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { database } from "../../src/shared/server/database/client.ts";
import { applyMigration } from "../../src/shared/server/database/migrations.ts";
if (existsSync(new URL("../../.env", import.meta.url)))
  process.loadEnvFile(new URL("../../.env", import.meta.url));
const db = database();
const connection = await db.connect();
try {
  const base = await readFile(
    new URL(
      "../../src/shared/server/database/migrations/2026-12-08-platform.sql",
      import.meta.url,
    ),
    "utf8",
  );
  await applyMigration(connection, "2026-12-08-platform-v1", base);
  const winthor = await readFile(
    new URL(
      "../../src/shared/server/database/migrations/2026-12-08-winthor-stock.sql",
      import.meta.url,
    ),
    "utf8",
  );
  await applyMigration(connection, "2026-12-08-winthor-stock-v1", winthor);
  const exactQuantities = await readFile(
    new URL(
      "../../src/shared/server/database/migrations/2026-12-09-winthor-exact-quantities.sql",
      import.meta.url,
    ),
    "utf8",
  );
  await applyMigration(
    connection,
    "2026-12-09-winthor-exact-quantities-v1",
    exactQuantities,
  );
  const productDetails = await readFile(
    new URL(
      "../../src/shared/server/database/migrations/2026-12-09-winthor-product-details.sql",
      import.meta.url,
    ),
    "utf8",
  );
  await applyMigration(
    connection,
    "2026-12-09-winthor-product-details-v1",
    productDetails,
  );
  console.log("Estrutura PostgreSQL criada/verificada.");
} finally {
  connection.release();
  await db.end();
}
