import { Pool } from "pg";
import { databaseConnectionString } from "./connection-url.ts";

const globalPool = globalThis as typeof globalThis & {
  catalogPool?: Pool;
  catalogSyncPool?: Pool;
};
/** Conex�o pequena; use a URL com pooler do PostgreSQL na Vercel. TLS vem da URL. */
export function database() {
  if (!process.env.DATABASE_URL)
    throw new Error("Configure DATABASE_URL para usar o cat�logo PostgreSQL.");
  return (globalPool.catalogPool ||= new Pool({
    connectionString: databaseConnectionString(process.env.DATABASE_URL),
    max: 3,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 20_000,
    statement_timeout: 20_000,
  }));
}
/** A importa��o em lote precisa de mais tempo que as consultas interativas. */
export function syncDatabase() {
  if (!process.env.DATABASE_URL)
    throw new Error("Configure DATABASE_URL para usar o cat�logo PostgreSQL.");
  return (globalPool.catalogSyncPool ||= new Pool({
    connectionString: databaseConnectionString(process.env.DATABASE_URL),
    max: 2,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 20_000,
    statement_timeout: 120_000,
  }));
}
export function usesDatabase() {
  const source = process.env.CATALOG_DATA_SOURCE || "json";
  if (!["json", "postgres", "shopify"].includes(source))
    throw new Error("CATALOG_DATA_SOURCE deve ser json, postgres ou shopify.");
  return source === "postgres";
}

