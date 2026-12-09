// Synthetic, in-memory database for browser tests. Never reads a production URL.
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { agendaSchema } from "../../src/shared/server/agenda/schema.ts";
import { jobSchema } from "../../src/shared/server/sync/jobs.ts";
const db = new PGlite();
for (const file of ["database/schema.sql", "sales/schema.sql"])
  await db.exec(
    await readFile(
      new URL(`../../src/shared/server/${file}`, import.meta.url),
      "utf8",
    ),
  );
await db.exec(agendaSchema);
await db.exec(jobSchema);
await db.exec(
  await readFile(
    new URL(
      "../../src/shared/server/database/migrations/2026-12-08-winthor-stock.sql",
      import.meta.url,
    ),
    "utf8",
  ),
);
await db.exec(
  await readFile(
    new URL(
      "../../src/shared/server/database/migrations/2026-12-09-winthor-exact-quantities.sql",
      import.meta.url,
    ),
    "utf8",
  ),
);
await db.exec(
  await readFile(
    new URL(
      "../../src/shared/server/database/migrations/2026-12-09-winthor-product-details.sql",
      import.meta.url,
    ),
    "utf8",
  ),
);
for (const [index, role] of [
  "gestor",
  "gerente_compras",
  "atendimento",
].entries())
  await db.query(
    "INSERT INTO pitterpan_admin_users(id,email,name,role,password_hash) VALUES($1,$2,$3,$4,$5)",
    [
      `11111111-1111-4111-8111-${String(index + 1).padStart(12, "0")}`,
      `${role}@example.test`,
      `Perfil ${role}`,
      role,
      process.env.ADMIN_PASSWORD_HASH,
    ],
  );
await db.exec(`INSERT INTO pitterpan_suppliers(id,code,name)
  SELECT md5(('supplier'||n)::text)::uuid,'SUP-'||n,'Fornecedor teste '||lpad(n::text,3,'0') FROM generate_series(1,26) n;`);
const store = "fixture.myshopify.com",
  snapshot = "00000000-0000-4000-8000-000000000001";
await db.query(
  "INSERT INTO catalog_imports(id,status,store_domain,completed_at) VALUES($1,'active',$2,now())",
  [snapshot, store],
);
await db.query("UPDATE catalog_state SET active_import=$1 WHERE singleton", [
  snapshot,
]);
await db.query(
  `INSERT INTO catalog_items(import_id,id,variant_id,product_id,name,sku,description,category,vendor,image_url,site_url,search_text,updated_at,price,currency)
 SELECT $1,'shopify-'||n,n::text,'gid://shopify/Product/'||n,'Produto de teste '||lpad(n::text,3,'0'),'TEST-'||n,'Descrição de teste','Festas','Marca de teste',NULL,'https://fixture.myshopify.com/products/test-'||n,'teste',now()::text,10,'BRL'
 FROM generate_series(1,60) n`,
  [snapshot],
);
await db.exec(
  "UPDATE catalog_items SET sku=substring(sku from 6),image_url='https://cdn.shopify.com/test-product.png' WHERE variant_id::int BETWEEN 1 AND 9",
);
await db.exec(
  "UPDATE catalog_items SET category=CASE variant_id::int % 6 WHEN 0 THEN 'Balões' WHEN 1 THEN 'Confeitaria' WHEN 2 THEN 'Decoração' WHEN 3 THEN 'Descartáveis' WHEN 4 THEN 'Fantasias' ELSE 'Festas' END",
);
await db.query(
  `INSERT INTO pitterpan_sales_orders(store,id,name,processed_at,updated_at,financial_status,fulfillment_status,test,currency,total,received,refunded,net,transactions_status,transactions_checked_at,transactions_version)
 VALUES($1,'gid://shopify/Order/1','TEST-1001','2026-09-01','2026-12-08T12:00:00Z','PARTIALLY_REFUNDED','FULFILLED',false,'BRL',150,150,25,125,'checked',now(),'2026-12-08T12:00:00Z'),
 ($1,'gid://shopify/Order/2','TEST-1002','2026-11-20','2026-12-08T12:00:00Z','PAID','UNFULFILLED',false,'BRL',120,120,0,120,'checked',now(),'2026-12-08T12:00:00Z')`,
  [store],
);
await db.query(
  `INSERT INTO pitterpan_sales_transactions(store,order_id,id,kind,status,processed_at,test,gateway,amount,currency)
 VALUES($1,'gid://shopify/Order/1','gid://shopify/OrderTransaction/1','REFUND','SUCCESS','2026-11-25T13:00:00Z',false,'Pagamento de teste',25,'BRL'),
 ($1,'gid://shopify/Order/2','gid://shopify/OrderTransaction/2','SALE','SUCCESS','2026-11-20T13:00:00Z',false,'Pagamento de teste',120,'BRL')`,
  [store],
);
await db.query(
  "INSERT INTO pitterpan_sales_sync(store,completed_at,coverage_from) VALUES($1,now(),'2026-01-01')",
  [store],
);
globalThis.catalogPool = {
  query: db.query.bind(db),
  connect: async () => ({ query: db.query.bind(db), release() {} }),
  end: async () => db.close(),
};
