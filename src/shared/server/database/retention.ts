import type { SqlClient } from "./catalog-repository.ts";
/** Keep metadata/history, the active snapshot, recent versions and every in-progress job. */
export async function retentionPlan(db: SqlClient, days = 90, keep = 3) {
  if (
    !Number.isInteger(days) ||
    days < 30 ||
    !Number.isInteger(keep) ||
    keep < 3
  )
    throw new Error("Retenção mínima de 30 dias e três versões.");
  return (
    await db.query<{
      id: string;
      completed_at: string | null;
      items: string;
      raw: string;
    }>(
      `WITH ranked AS (
      SELECT id,completed_at,started_at,row_number() OVER(ORDER BY COALESCE(completed_at,started_at) DESC,id) AS position
      FROM catalog_imports WHERE status IN ('retired','failed')
    ) SELECT r.id,r.completed_at::text,
      (SELECT count(*)::text FROM catalog_items i WHERE i.import_id=r.id) AS items,
      (SELECT count(*)::text FROM catalog_raw x WHERE x.import_id=r.id) AS raw
    FROM ranked r WHERE position>$2 AND COALESCE(completed_at,started_at)<now()-($1::int*interval '1 day')
      AND NOT EXISTS(SELECT 1 FROM catalog_state s WHERE s.active_import=r.id)
      AND NOT EXISTS(SELECT 1 FROM pitterpan_sync_jobs j WHERE j.base_import=r.id AND j.status IN ('queued','running'))
      AND (EXISTS(SELECT 1 FROM catalog_items i WHERE i.import_id=r.id) OR EXISTS(SELECT 1 FROM catalog_raw x WHERE x.import_id=r.id))
    ORDER BY COALESCE(completed_at,started_at),id LIMIT 10`,
      [days, keep],
    )
  ).rows;
}
/** Explicit maintenance only. Selection is repeated under the publisher's state lock. */
export async function pruneCatalogPayloads(db: SqlClient, days = 90, keep = 3) {
  await db.query("BEGIN");
  try {
    await db.query(
      "SELECT singleton FROM catalog_state WHERE singleton FOR UPDATE",
    );
    const plan = await retentionPlan(db, days, keep);
    const ids = plan.map((row) => row.id);
    if (ids.length) {
      await db.query(
        "DELETE FROM catalog_items WHERE import_id=ANY($1::uuid[])",
        [ids],
      );
      await db.query(
        "DELETE FROM catalog_raw WHERE import_id=ANY($1::uuid[])",
        [ids],
      );
      await db.query(
        "DELETE FROM catalog_collections WHERE import_id=ANY($1::uuid[])",
        [ids],
      );
    }
    await db.query("COMMIT");
    return plan;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}
