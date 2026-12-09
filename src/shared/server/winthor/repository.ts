import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { SqlClient } from "../database/catalog-repository.ts";
import type { StockMessage } from "./contract.ts";
export class WinthorError extends Error {
  status: number;
  constructor(message: string, status = 409) {
    super(message);
    this.status = status;
  }
}
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export async function winthorTransaction<T>(
  db: SqlClient,
  run: () => Promise<T>,
) {
  await db.query("BEGIN");
  try {
    await db.query("SELECT pg_advisory_xact_lock(81643070)");
    const result = await run();
    await db.query("COMMIT");
    return result;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}
export async function createConnector(
  db: SqlClient,
  name: string,
  actor: string,
) {
  return winthorTransaction(db, async () => {
    const token = randomBytes(32).toString("hex"),
      id = randomUUID();
    await db.query(
      "UPDATE pitterpan_winthor_connectors SET active=false WHERE active",
    );
    await db.query(
      "UPDATE pitterpan_winthor_imports SET status='failed' WHERE status='loading'",
    );
    await db.query(
      "INSERT INTO pitterpan_winthor_connectors(id,name,token_hash,created_by) VALUES($1,$2,$3,$4)",
      [id, name, hash(token), actor],
    );
    await db.query(
      "INSERT INTO pitterpan_admin_events(actor,action) VALUES($1,'winthor.connector.created')",
      [actor],
    );
    return { id, token };
  });
}
export async function revokeConnector(db: SqlClient, actor: string) {
  return winthorTransaction(db, async () => {
    await db.query(
      "UPDATE pitterpan_winthor_connectors SET active=false WHERE active",
    );
    await db.query(
      "UPDATE pitterpan_winthor_imports SET status='failed' WHERE status='loading'",
    );
    await db.query(
      "INSERT INTO pitterpan_admin_events(actor,action) VALUES($1,'winthor.connector.revoked')",
      [actor],
    );
  });
}
type Import = {
  id: string;
  connector_id: string;
  status: string;
  expected_rows: number;
  received_rows: number;
  next_batch: number;
  branches: { code: string; name: string }[];
  observed_at: string | Date;
};
export async function ingestStock(
  db: SqlClient,
  token: string,
  message: StockMessage,
) {
  if (!/^[a-f0-9]{64}$/.test(token))
    throw new WinthorError("Chave inválida.", 401);
  return winthorTransaction(db, async () => {
    const connector = (
      await db.query<{ id: string }>(
        "SELECT id FROM pitterpan_winthor_connectors WHERE token_hash=$1 AND active FOR UPDATE",
        [hash(token)],
      )
    ).rows[0];
    if (!connector) throw new WinthorError("Conector não autorizado.", 401);
    await db.query(
      "UPDATE pitterpan_winthor_connectors SET last_seen_at=now(),health=$2 WHERE id=$1",
      [connector.id, message.action === "health" ? message.health : "online"],
    );
    if (message.action === "health") return { accepted: true };
    const existing = (
      await db.query<Import>(
        "SELECT * FROM pitterpan_winthor_imports WHERE id=$1 FOR UPDATE",
        [message.id],
      )
    ).rows[0];
    if (message.action === "start") {
      const age = Date.now() - Date.parse(message.observedAt);
      if (age < -300000 || age > 3600000)
        throw new WinthorError(
          "Confira o relógio do Oracle: data da leitura fora do intervalo permitido.",
        );
      if (
        new Set(message.branches.map((b) => b.code)).size !==
        message.branches.length
      )
        throw new WinthorError("Filiais repetidas na origem.");
      if (existing) {
        if (
          existing.connector_id !== connector.id ||
          existing.expected_rows !== message.expectedRows ||
          new Date(existing.observed_at).toISOString() !==
            new Date(message.observedAt).toISOString() ||
          JSON.stringify(existing.branches) !==
            JSON.stringify(message.branches) ||
          !["loading", "active"].includes(existing.status)
        )
          throw new WinthorError(
            "Esta leitura já existe com outro conteúdo ou situação.",
          );
        return {
          id: existing.id,
          nextBatch: existing.next_batch,
          receivedRows: existing.received_rows,
        };
      }
      await db.query(
        "UPDATE pitterpan_winthor_imports SET status='failed' WHERE status='loading' AND started_at<now()-interval '30 minutes'",
      );
      await db.query(
        "DELETE FROM pitterpan_winthor_stock WHERE import_id IN(SELECT id FROM pitterpan_winthor_imports WHERE status='failed')",
      );
      await db.query(
        "DELETE FROM pitterpan_winthor_batches WHERE import_id IN(SELECT id FROM pitterpan_winthor_imports WHERE status='failed')",
      );
      const loading = await db.query(
        "SELECT id FROM pitterpan_winthor_imports WHERE status='loading'",
      );
      if (loading.rows.length)
        throw new WinthorError(
          "Uma leitura ainda está em andamento. Aguarde até 30 minutos para retomar após uma interrupção.",
        );
      const active = (
        await db.query<{ observed_at: string | Date }>(
          "SELECT observed_at FROM pitterpan_winthor_imports WHERE status='active'",
        )
      ).rows[0];
      if (
        active &&
        Date.parse(message.observedAt) <= new Date(active.observed_at).getTime()
      )
        throw new WinthorError("A leitura é anterior à versão já publicada.");
      await db.query(
        "INSERT INTO pitterpan_winthor_imports(id,connector_id,observed_at,expected_rows,branches) VALUES($1,$2,$3,$4,$5::jsonb)",
        [
          message.id,
          connector.id,
          message.observedAt,
          message.expectedRows,
          JSON.stringify(message.branches),
        ],
      );
      return { id: message.id, nextBatch: 0, receivedRows: 0 };
    }
    if (!existing || existing.connector_id !== connector.id)
      throw new WinthorError("Leitura não encontrada.");
    if (message.action === "abort") {
      await db.query(
        "UPDATE pitterpan_winthor_imports SET status='failed' WHERE id=$1 AND status='loading'",
        [message.id],
      );
      await db.query(
        "DELETE FROM pitterpan_winthor_stock WHERE import_id=$1 AND EXISTS(SELECT 1 FROM pitterpan_winthor_imports WHERE id=$1 AND status='failed')",
        [message.id],
      );
      await db.query(
        "DELETE FROM pitterpan_winthor_batches WHERE import_id=$1 AND EXISTS(SELECT 1 FROM pitterpan_winthor_imports WHERE id=$1 AND status='failed')",
        [message.id],
      );
      return { accepted: true };
    }
    if (message.action === "finish" && existing.status === "active")
      return { published: true, receivedRows: existing.received_rows };
    if (existing.status !== "loading")
      throw new WinthorError("Esta leitura não recebe mais lotes.");
    if (message.action === "batch") {
      const digest = hash(JSON.stringify(message.rows));
      const receipt = (
        await db.query<{ hash: string }>(
          "SELECT hash FROM pitterpan_winthor_batches WHERE import_id=$1 AND batch=$2",
          [message.id, message.batch],
        )
      ).rows[0];
      if (receipt) {
        if (receipt.hash !== digest)
          throw new WinthorError("Lote repetido com conteúdo diferente.");
        return {
          nextBatch: existing.next_batch,
          receivedRows: existing.received_rows,
        };
      }
      if (
        message.batch !== existing.next_batch ||
        existing.received_rows + message.rows.length > existing.expected_rows
      )
        throw new WinthorError("Sequência ou tamanho da leitura inválidos.");
      if (
        message.rows.some(
          (row) => !existing.branches.some((b) => b.code === row.branch),
        )
      )
        throw new WinthorError("O lote contém uma filial fora da seleção.");
      const distinct = new Set(
        message.rows.map((row) => JSON.stringify([row.branch, row.product])),
      );
      if (distinct.size !== message.rows.length)
        throw new WinthorError("Produto repetido na mesma filial.");
      await db.query(
        `INSERT INTO pitterpan_winthor_stock(import_id,branch_code,product_code,name,barcode,unit,balance,reserved)
        SELECT $1,x.branch,x.product,x.name,x.barcode,x.unit,x.balance::numeric,x.reserved::numeric
        FROM jsonb_to_recordset($2::jsonb) AS x(branch text,product text,name text,barcode text,unit text,balance text,reserved text)`,
        [message.id, JSON.stringify(message.rows)],
      );
      await db.query(
        "INSERT INTO pitterpan_winthor_batches(import_id,batch,hash) VALUES($1,$2,$3)",
        [message.id, message.batch, digest],
      );
      await db.query(
        "UPDATE pitterpan_winthor_imports SET received_rows=received_rows+$2,next_batch=next_batch+1 WHERE id=$1",
        [message.id, message.rows.length],
      );
      return {
        nextBatch: existing.next_batch + 1,
        receivedRows: existing.received_rows + message.rows.length,
      };
    }
    if (existing.received_rows !== existing.expected_rows)
      throw new WinthorError(
        "A leitura está incompleta. A versão anterior foi preservada.",
      );
    await db.query(
      "UPDATE pitterpan_winthor_imports SET status='retired' WHERE status='active'",
    );
    await db.query(
      "UPDATE pitterpan_winthor_imports SET status='active',completed_at=now() WHERE id=$1",
      [message.id],
    );
    await db.query(
      "UPDATE pitterpan_winthor_state SET active_import=$1 WHERE singleton",
      [message.id],
    );
    await db.query(`DELETE FROM pitterpan_winthor_stock WHERE import_id IN (
      SELECT id FROM pitterpan_winthor_imports WHERE status IN ('retired','failed')
      AND id NOT IN (SELECT id FROM pitterpan_winthor_imports WHERE status='retired' ORDER BY completed_at DESC LIMIT 2))`);
    await db.query(
      "DELETE FROM pitterpan_winthor_imports WHERE status IN ('retired','failed') AND started_at<now()-interval '7 days' AND id NOT IN(SELECT import_id FROM pitterpan_winthor_stock)",
    );
    return { published: true, receivedRows: existing.received_rows };
  });
}
export async function readWinthorStock(
  db: SqlClient,
  query = "",
  branch = "",
  requestedPage = 1,
) {
  const connector =
    (
      await db.query<{
        id: string;
        name: string;
        active: boolean;
        last_seen_at: string | null;
        health: string;
      }>(
        "SELECT id,name,active,last_seen_at,health FROM pitterpan_winthor_connectors ORDER BY created_at DESC LIMIT 1",
      )
    ).rows[0] ?? null;
  const snapshot =
    (
      await db.query<
        Import & {
          completed_at: string;
          missing_descriptions: number;
          missing_balances: number;
        }
      >(
        "SELECT i.*, (SELECT count(*)::int FROM pitterpan_winthor_stock w WHERE w.import_id=i.id AND w.name='') AS missing_descriptions, (SELECT count(*)::int FROM pitterpan_winthor_stock w WHERE w.import_id=i.id AND w.balance IS NULL) AS missing_balances FROM pitterpan_winthor_state s JOIN pitterpan_winthor_imports i ON i.id=s.active_import WHERE s.singleton",
      )
    ).rows[0] ?? null;
  if (!snapshot)
    return { connector, snapshot, rows: [], total: 0, page: 1, pages: 1 };
  const search = query.replace(/[\\%_]/g, "\\$&");
  const values = [snapshot.id, `%${search}%`, branch];
  const where =
    "import_id=$1 AND (name ILIKE $2 OR barcode ILIKE $2 OR product_code ILIKE $2) AND ($3='' OR branch_code=$3)";
  const total = Number(
    (
      await db.query<{ total: string }>(
        `SELECT count(*) AS total FROM pitterpan_winthor_stock WHERE ${where}`,
        values,
      )
    ).rows[0].total,
  );
  const pages = Math.max(1, Math.ceil(total / 8)),
    page = Math.min(pages, Math.max(1, Math.trunc(requestedPage) || 1));
  const rows = (
    await db.query<{
      branch_code: string;
      product_code: string;
      name: string;
      barcode: string;
      unit: string;
      balance: string | null;
      reserved: string | null;
    }>(
      `SELECT branch_code,product_code,name,barcode,unit,balance::text,reserved::text FROM pitterpan_winthor_stock WHERE ${where} ORDER BY name,product_code,branch_code LIMIT 8 OFFSET $4`,
      [...values, (page - 1) * 8],
    )
  ).rows;
  return { connector, snapshot, rows, total, page, pages };
}
