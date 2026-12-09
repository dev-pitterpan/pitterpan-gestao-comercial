import type { SqlClient } from "../database/catalog-repository.ts";
import { containsPattern } from "../../lib/admin/filters.ts";
export const qualityIssues = {
  image: "Sem foto principal",
  description: "Sem descrição",
  category: "Sem categoria",
  vendor: "Sem marca/fornecedor",
  sku: "Sem SKU",
  duplicate: "SKU repetido",
  price: "Preço zero",
  html: "HTML para revisar",
} as const;
export type QualityIssue = keyof typeof qualityIssues;
const cte = `WITH active AS (
 SELECT i.* FROM catalog_items i JOIN catalog_state s ON s.singleton AND s.active_import=i.import_id
), duplicates AS (
 SELECT btrim(sku) AS sku FROM active WHERE btrim(COALESCE(sku,''))<>'' GROUP BY btrim(sku) HAVING count(*)>1
), inventory AS (
 SELECT i.id,i.product_id,i.variant_id,i.name,i.sku,i.category,i.vendor,i.image_url,i.site_url,i.price::text,
 array_remove(ARRAY[
 CASE WHEN NULLIF(i.image_url,'') IS NULL THEN 'image' END,
 CASE WHEN btrim(i.description)='' THEN 'description' END,
 CASE WHEN btrim(i.category) IN ('','Sem categoria') THEN 'category' END,
 CASE WHEN btrim(i.vendor)='' THEN 'vendor' END,
 CASE WHEN btrim(COALESCE(i.sku,''))='' THEN 'sku' END,
 CASE WHEN EXISTS(SELECT 1 FROM duplicates d WHERE d.sku=btrim(i.sku)) THEN 'duplicate' END,
 CASE WHEN i.price=0 THEN 'price' END,
 CASE WHEN EXISTS(SELECT 1 FROM catalog_raw r WHERE r.import_id=i.import_id AND r.data->>'id'=i.product_id
 AND COALESCE(r.data->>'descriptionHtml','') ~* '(data-message-|data-turn-id|data-start=|data-section-id|PDq2pG)') THEN 'html' END
 ],NULL)::text[] AS issues FROM active i
)`;
export async function readCatalogQuality(
  db: SqlClient,
  search = "",
  issue = "all",
  requested = 1,
) {
  const selected = Object.hasOwn(qualityIssues, issue) ? issue : "all";
  const where = `WHERE ($1='' OR i.name ILIKE $1 OR i.sku ILIKE $1)
    AND (($2='all' AND cardinality(i.issues)>0) OR $2=ANY(i.issues))`;
  const values = [
    search.trim() ? containsPattern(search.trim().slice(0, 200)) : "",
    selected,
  ];
  const snapshot = await db.query<{
    completed_at: string;
    store_domain: string;
    html_checked: boolean;
  }>(
    `SELECT i.completed_at::text,i.store_domain,EXISTS(SELECT 1 FROM catalog_raw r WHERE r.import_id=i.id AND r.data ? 'descriptionHtml') AS html_checked
    FROM catalog_imports i JOIN catalog_state s ON s.singleton AND s.active_import=i.id`,
  );
  const summary = await db.query<{
    variants: string;
    products: string;
    affected: string;
    missing_images: string;
    duplicate_skus: string;
    issue_counts: Record<string, number>;
  }>(
    `${cte} SELECT count(*)::text AS variants,count(DISTINCT product_id)::text AS products,
    count(*) FILTER(WHERE cardinality(issues)>0)::text AS affected,
    count(*) FILTER(WHERE 'image'=ANY(issues))::text AS missing_images,
    count(*) FILTER(WHERE 'duplicate'=ANY(issues))::text AS duplicate_skus FROM inventory`,
  );
  const facets = await db.query<{ counts: Record<string, number> }>(
    `${cte} SELECT jsonb_build_object('all',count(*) FILTER(WHERE cardinality(issues)>0),${Object.keys(
      qualityIssues,
    )
      .map((key) => `'${key}',count(*) FILTER(WHERE '${key}'=ANY(issues))`)
      .join(
        ",",
      )}) counts FROM inventory i WHERE ($1='' OR i.name ILIKE $1 OR i.sku ILIKE $1)`,
    [values[0]],
  );
  const counted = await db.query<{ total: string }>(
    `${cte} SELECT count(*)::text AS total FROM inventory i ${where}`,
    values,
  );
  const total = Number(counted.rows[0].total),
    pages = Math.max(1, Math.ceil(total / 25));
  const page = Math.max(1, Math.min(pages, Math.floor(requested) || 1));
  const rows = await db.query<{
    id: string;
    product_id: string;
    name: string;
    sku: string | null;
    category: string;
    vendor: string;
    image_url: string | null;
    issues: QualityIssue[];
  }>(
    `${cte} SELECT * FROM inventory i ${where} ORDER BY cardinality(i.issues) DESC,i.name,i.id LIMIT 25 OFFSET $3`,
    [...values, (page - 1) * 25],
  );
  return {
    rows: rows.rows,
    summary: summary.rows[0],
    snapshot: snapshot.rows[0] || null,
    facets: facets.rows[0].counts,
    page,
    pages,
    total,
    issue: selected,
  };
}
