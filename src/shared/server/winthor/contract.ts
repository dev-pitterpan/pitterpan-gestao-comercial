import { z } from "zod";
const code = z.string().regex(/^[A-Za-z0-9._-]{1,40}$/);
const quantity = z
  .string()
  .regex(/^-?(?:0|[1-9]\d{0,125})(?:\.\d{1,130})?$/)
  .nullable();
export const stockRow = z
  .object({
    branch: code,
    product: code,
    name: z.string().trim().max(32767),
    barcode: z.string().max(80).default(""),
    unit: z.string().max(20).default(""),
    balance: quantity,
    reserved: quantity,
  })
  .strict();
export const stockMessage = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("start"),
      id: z.uuid(),
      observedAt: z.iso.datetime(),
      expectedRows: z.number().int().min(1).max(200000),
      branches: z
        .array(
          z.object({ code, name: z.string().trim().min(1).max(120) }).strict(),
        )
        .min(1)
        .max(100),
    })
    .strict(),
  z
    .object({
      action: z.literal("batch"),
      id: z.uuid(),
      batch: z.number().int().min(0).max(199999),
      rows: z.array(stockRow).min(1).max(500),
    })
    .strict(),
  z.object({ action: z.literal("finish"), id: z.uuid() }).strict(),
  z.object({ action: z.literal("abort"), id: z.uuid() }).strict(),
  z
    .object({
      action: z.literal("health"),
      health: z.enum([
        "online",
        "oracle_unavailable",
        "schema_unavailable",
        "sync_failed",
      ]),
    })
    .strict(),
]);
export type StockMessage = z.infer<typeof stockMessage>;
export function stockQuantity(value: string | null) {
  if (value === null) return "Não informado";
  const [integer, decimal = ""] = value.split(".");
  const fraction = decimal.replace(/0+$/, "");
  return (
    integer.replace(/\B(?=(\d{3})+(?!\d))/g, ".") +
    (fraction ? `,${fraction}` : "")
  );
}
