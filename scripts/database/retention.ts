import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { database } from "../../src/shared/server/database/client.ts";
import {
  retentionPlan,
  pruneCatalogPayloads,
} from "../../src/shared/server/database/retention.ts";
if (existsSync(".env")) process.loadEnvFile(".env");
const { values } = parseArgs({
  options: {
    apply: { type: "boolean", default: false },
    days: { type: "string", default: "90" },
    keep: { type: "string", default: "3" },
  },
});
const pool = database(),
  db = await pool.connect();
try {
  const plan = values.apply
    ? await pruneCatalogPayloads(db, Number(values.days), Number(values.keep))
    : await retentionPlan(db, Number(values.days), Number(values.keep));
  console.log(
    JSON.stringify(
      {
        mode: values.apply ? "aplicado" : "simulação; nada removido",
        versions: plan,
      },
      null,
      2,
    ),
  );
} finally {
  db.release();
  await pool.end();
}
