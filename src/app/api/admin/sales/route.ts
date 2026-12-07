import { apiSession, sameOrigin } from "@shared/server/auth/session";
import { database } from "@shared/server/database/client";
import {
  salesReady,
  salesConfig,
  salesClient,
} from "@shared/server/sales/config";
import {
  salesFilterSchema,
  decodeOrderCursor,
} from "@shared/server/sales/filters";
import {
  readSalesOperations,
  readSalesFinance,
  readSalesOrders,
  readSales,
  readSoldProducts,
} from "@shared/server/sales/repository";
import { fillQueueLivePhotos } from "@shared/server/sales/product-photos";
import { cachedShopifyClient } from "@shared/server/shopify/cached-client";
import {
  readRefundAttempts,
  readShippingAddresses,
} from "@shared/server/sales/fulfillment-details";
import { syncSalesPage } from "@shared/server/sales/sync";
export const runtime = "nodejs";
export const maxDuration = 300;
const unavailable = () =>
  Response.json(
    {
      error:
        "Configure a conexão de vendas e execute a migração exclusiva do módulo.",
    },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
export async function GET(request: Request) {
  const auth = await apiSession(["admin", "gestor"]);
  if (auth.error) return auth.error;
  if (!salesReady()) return unavailable();
  const url = new URL(request.url),
    days = Number(url.searchParams.get("days") || 30),
    after = url.searchParams.get("after") || undefined;
  if (
    !Number.isInteger(days) ||
    ![1, 7, 30, 60].includes(days) ||
    (after && !/^\d{1,18}$/.test(after))
  )
    return Response.json({ error: "Filtro inválido." }, { status: 400 });
  const parsed = salesFilterSchema.safeParse({
    start: url.searchParams.get("start") || "",
    end: url.searchParams.get("end") || "",
    status: url.searchParams.get("status") || "all",
    fulfillment: url.searchParams.get("fulfillment") || "all",
    delivery: url.searchParams.get("delivery") || "all",
    category: url.searchParams.get("category") || "",
  });
  const productPage = Number(url.searchParams.get("productPage") || 1);
  const productSearch = url.searchParams.get("productSearch") || "";
  if (
    !Number.isInteger(productPage) ||
    productPage < 1 ||
    productPage > 10000 ||
    productSearch.length > 200
  )
    return Response.json({ error: "Filtros inválidos." }, { status: 400 });
  const orderCursor = url.searchParams.get("orderCursor") || undefined;
  const orderPage = url.searchParams.has("orderPage")
    ? Number(url.searchParams.get("orderPage"))
    : undefined;
  if (
    orderPage !== undefined &&
    (!Number.isSafeInteger(orderPage) ||
      orderPage < 1 ||
      orderPage > 100000 ||
      orderCursor)
  )
    return Response.json(
      { error: "Página de pedidos inválida." },
      { status: 400 },
    );
  if (
    !parsed.success ||
    (url.searchParams.has("view") &&
      !["orders", "finance", "sold-products", "operations"].includes(
        url.searchParams.get("view") || "",
      ))
  )
    return Response.json({ error: "Filtro inválido." }, { status: 400 });
  try {
    decodeOrderCursor(orderCursor);
  } catch {
    return Response.json({ error: "Cursor inválido." }, { status: 400 });
  }
  try {
    const db = await database().connect();
    const data = await (async () => {
      try {
        await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
        const data =
          url.searchParams.get("view") === "operations"
            ? await readSalesOperations(
                db,
                salesConfig().SHOPIFY_SALES_STORE_DOMAIN,
                days,
                parsed.data,
              )
            : url.searchParams.get("view") === "sold-products"
              ? await readSoldProducts(
                  db,
                  salesConfig().SHOPIFY_SALES_STORE_DOMAIN,
                  days,
                  parsed.data,
                  productPage,
                  productSearch,
                )
              : url.searchParams.get("view") === "finance"
                ? await readSalesFinance(
                    db,
                    salesConfig().SHOPIFY_SALES_STORE_DOMAIN,
                    days,
                    parsed.data,
                  )
                : url.searchParams.get("view") === "orders"
                  ? await readSalesOrders(
                      db,
                      salesConfig().SHOPIFY_SALES_STORE_DOMAIN,
                      days,
                      parsed.data,
                      orderCursor,
                      orderPage,
                    )
                  : await readSales(
                      db,
                      salesConfig().SHOPIFY_SALES_STORE_DOMAIN,
                      days,
                      after,
                      parsed.data,
                      {
                        includeRanking: url.searchParams.get("ranking") !== "0",
                        includeDaily: url.searchParams.get("daily") === "1",
                      },
                    );
        await db.query("COMMIT");
        return data;
      } catch (error) {
        await db.query("ROLLBACK");
        throw error;
      } finally {
        db.release();
      }
    })();
    const addresses =
      url.searchParams.get("addresses") === "1" && "orders" in data
        ? readShippingAddresses(
            salesClient(),
            data.orders
              .filter((order) => order.delivery_kind !== "PICKUP")
              .map((order) => order.id),
          )
        : undefined;
    const refundAttempts =
      url.searchParams.get("refundAttempts") === "1" && "orders" in data
        ? readRefundAttempts(
            salesClient(),
            data.orders
              .filter((order) => Number(order.received) > 0)
              .map((order) => order.id),
          )
        : undefined;
    // Optional photo lookup runs after releasing the transaction and cannot block orders on failure.
    if (
      "orderPreviews" in data &&
      process.env.CATALOG_DATA_SOURCE === "shopify" &&
      process.env.SHOPIFY_STORE_DOMAIN ===
        salesConfig().SHOPIFY_SALES_STORE_DOMAIN
    ) {
      const missing = Object.values(data.orderPreviews)
        .flatMap((order) => order.products)
        .filter((product) => !product.image_url);
      if (missing.length)
        try {
          await fillQueueLivePhotos(
            missing,
            cachedShopifyClient({ timeoutMs: 2500 }),
          );
        } catch {
          console.warn(
            "Fotos dos pedidos: exibindo imagens importadas disponíveis.",
          );
        }
    }
    return Response.json(
      {
        ...data,
        shippingAddresses: await addresses,
        refundAttempts: await refundAttempts,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return unavailable();
  }
}
export async function POST(request: Request) {
  const auth = await apiSession(["admin", "gestor"]);
  if (auth.error) return auth.error;
  if (!sameOrigin(request))
    return Response.json({ error: "Origem inválida." }, { status: 403 });
  if (!salesReady()) return unavailable();
  try {
    const result = await syncSalesPage();
    return Response.json(result, {
      status: result.busy ? 409 : 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      {
        error:
          "Atualização interrompida. Dados já lidos foram preservados. Confira banco, permissões de pedidos e versão da API; tente novamente para retomar.",
      },
      { status: 503 },
    );
  }
}
