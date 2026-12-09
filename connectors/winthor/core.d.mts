export const MANAGEMENT_ORIGIN: string;
export function identifier(value: string): string;
export type Branch = { code: string; name: string };
export function selectedBranches(value: unknown): Branch[];
export function quantity(value: unknown): string | null;
export function schemaColumns(
  rows: { TABLE_NAME: string; COLUMN_NAME: string }[],
): Set<string>;
export function stockQuery(
  owner: string,
  found: Set<string>,
  branches: Branch[],
): string;
export function normalizeRow(row: Record<string, unknown>): {
  branch: string;
  product: string;
  name: string;
  barcode: string;
  unit: string;
  balance: string | null;
  reserved: string | null;
  attributes: Record<string, string | null>;
};
export function stockBatches(
  rows: ReturnType<typeof normalizeRow>[],
): ReturnType<typeof normalizeRow>[][];
export function postStock(
  token: string,
  body: unknown,
  fetcher?: (url: string, options: RequestInit) => Promise<Response>,
  wait?: (ms: number) => Promise<void>,
): Promise<Record<string, unknown>>;
export const CONNECTOR_VERSION: string;
export const productFields: Record<string, string[]>;
export const productLookups: Record<string, string[]>;
export function availableProductFields(found: Set<string>): string[];
