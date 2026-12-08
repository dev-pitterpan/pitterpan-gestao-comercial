import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { bulkVariantRecordSql } from "../src/shared/server/database/catalog-raw.ts";
import { normalizeVariant } from "../src/shared/server/shopify/normalize.ts";
import { loadShopifyCatalog } from "../src/shared/server/shopify/catalog.ts";
const own = "https://cdn.shopify.com/variant.jpg",
  parentPhoto = "https://cdn.shopify.com/product.jpg";
const parent = {
  id: "gid://shopify/Product/1",
  status: "ACTIVE",
  title: "Produto de teste",
  description: "Descrição",
  productType: "Festas",
  vendor: "Marca",
  tags: [],
  onlineStoreUrl: "https://fixture.myshopify.com/products/test",
  updatedAt: "2026-12-08T12:00:00Z",
  featuredMedia: { image: { url: parentPhoto } },
};
const variant = {
  id: "gid://shopify/ProductVariant/1",
  price: "10.00",
  title: "Variante",
  sku: "TEST-1",
  inventoryQuantity: 1,
};
test("exportação resolve a mídia da variante pelo ID, sem trocar pela foto de outro item", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "CREATE TABLE catalog_raw(import_id text,line int,data jsonb)",
    );
    for (const [line, data] of [
      [1, variant],
      [
        2,
        {
          id: "gid://shopify/MediaImage/1",
          __parentId: variant.id,
          image: { url: own },
        },
      ],
      [
        3,
        {
          id: "gid://shopify/MediaImage/2",
          __parentId: "gid://shopify/ProductVariant/2",
          image: { url: "https://cdn.shopify.com/other.jpg" },
        },
      ],
    ] as const)
      await db.query("INSERT INTO catalog_raw VALUES('test',$1,$2::jsonb)", [
        line,
        JSON.stringify(data),
      ]);
    const rows = await db.query<{ variant: Record<string, unknown> }>(
      `SELECT ${bulkVariantRecordSql} AS variant FROM catalog_raw v WHERE line=1`,
    );
    assert.equal(
      normalizeVariant(parent, rows.rows[0].variant, [], [])!.image_url,
      own,
    );
    await db.query("DELETE FROM catalog_raw WHERE line=2");
    const fallback = await db.query<{ variant: Record<string, unknown> }>(
      `SELECT ${bulkVariantRecordSql} AS variant FROM catalog_raw v WHERE line=1`,
    );
    assert.equal(
      normalizeVariant(parent, fallback.rows[0].variant, [], [])!.image_url,
      parentPhoto,
    );
  } finally {
    await db.close();
  }
});
test("leitura do catálogo usa as mídias atuais e mantém a foto específica da variante", async () => {
  const connection = <T>(nodes: T[]) => ({
    nodes,
    pageInfo: { hasNextPage: false, endCursor: null },
  });
  const queries: string[] = [];
  const result = await loadShopifyCatalog({
    query: async <T>(query: string): Promise<T> => {
      queries.push(query);
      if (query.includes("shop { currencyCode"))
        return { shop: { currencyCode: "BRL" } } as T;
      return {
        products: connection([
          {
            ...parent,
            handle: "test",
            variants: connection([
              {
                ...variant,
                inventoryPolicy: "DENY",
                compareAtPrice: null,
                media: { nodes: [{ image: { url: own } }] },
              },
            ]),
            collections: connection([]),
          },
        ]),
      } as T;
    },
  });
  assert.equal(result.products[0].image, own);
  assert.ok(queries.some((query) => query.includes("media(first:1)")));
  assert.ok(!queries.some((query) => query.includes("featuredImage")));
});
