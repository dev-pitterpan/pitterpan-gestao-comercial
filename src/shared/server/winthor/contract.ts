import { z } from "zod";
const code = z.string().regex(/^[A-Za-z0-9._-]{1,40}$/);
const quantity = z
  .string()
  .regex(/^-?(?:0|[1-9]\d{0,125})(?:\.\d{1,130})?$/)
  .nullable();
export const productAttributeKeys = [
  "ncm",
  "reference",
  "packaging",
  "brandCode",
  "departmentCode",
  "sectionCode",
  "supplierCode",
  "observation",
  "brand",
  "department",
  "section",
  "supplier",
  "blockedFlag",
  "blockedQuantity",
  "excludedAt",
  "grossWeight",
  "netWeight",
  "unitsPerCase",
] as const;
const attributeText = z.string().trim().max(32767).nullable().optional();
export const productAttributes = z
  .object({
    ncm: attributeText,
    reference: attributeText,
    packaging: attributeText,
    brandCode: attributeText,
    departmentCode: attributeText,
    sectionCode: attributeText,
    supplierCode: attributeText,
    observation: attributeText,
    brand: attributeText,
    department: attributeText,
    section: attributeText,
    supplier: attributeText,
    blockedFlag: attributeText,
    blockedQuantity: quantity.optional(),
    grossWeight: attributeText,
    netWeight: attributeText,
    unitsPerCase: attributeText,
    excludedAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
  })
  .strict();
export type ProductAttributes = z.infer<typeof productAttributes>;
export type StockStatus = "positive" | "zero" | "negative" | "unknown";
export function stockStatus(value: string | null): StockStatus {
  if (value === null) return "unknown";
  if (/^-?0(?:\.0*)?$/.test(value)) return "zero";
  return value.startsWith("-") ? "negative" : "positive";
}
export function productFlags(attributes: ProductAttributes) {
  return {
    discontinued: ["FL", "FORA DE LINHA"].includes(
      attributes.observation?.toUpperCase() ?? "",
    ),
    blocked:
      ["S", "SIM"].includes(attributes.blockedFlag?.toUpperCase() ?? "") ||
      (attributes.blockedQuantity != null &&
        stockStatus(attributes.blockedQuantity) === "positive"),
    excluded: !!attributes.excludedAt,
  };
}
export const stockRow = z
  .object({
    branch: code,
    product: code,
    name: z.string().trim().max(32767),
    barcode: z.string().max(80).default(""),
    unit: z.string().max(20).default(""),
    balance: quantity,
    reserved: quantity,
    attributes: productAttributes.optional(),
  })
  .strict();
export const stockMessage = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("start"),
      id: z.uuid(),
      observedAt: z.iso.datetime(),
      expectedRows: z.number().int().min(1).max(200000),
      connectorVersion: z
        .string()
        .regex(/^\d+\.\d+\.\d+$/)
        .max(32)
        .optional(),
      metadataFields: z
        .array(z.enum(productAttributeKeys))
        .max(productAttributeKeys.length)
        .optional(),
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
