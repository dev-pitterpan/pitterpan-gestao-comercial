import { start } from "workflow/api";
import { apiSession, sameOrigin } from "@shared/server/auth/session";
import { database } from "@shared/server/database/client";
import { salesReady, salesConfig } from "@shared/server/sales/config";
import { salesSync } from "@shared/workflows/sales-sync";
import { z } from "zod";
import { dateRangeSchema } from "@shared/lib/admin/date-range";
import { readCashMovements } from "@shared/server/sales/transactions";
import { csvCell } from "@shared/lib/admin/csv";
const headers = { "Cache-Control": "no-store" };
export async function GET(request: Request) {
  const auth = await apiSession(["admin", "gestor"]);
  if (auth.error) return auth.error;
  const parsed = z
    .object({
      start: z.string(),
      end: z.string(),
      kind: z.enum(["all", "in", "out"]).default("all"),
      page: z.coerce.number().int().min(1).max(100000).default(1),
    })
    .refine(
      (value) => !!value.start && dateRangeSchema.safeParse(value).success,
    )
    .safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success)
    return Response.json(
      { error: "Período inválido." },
      { status: 400, headers },
    );
  if (!salesReady())
    return Response.json(
      { error: "Integração de vendas indisponível." },
      { status: 503, headers },
    );
  try {
    const { start, end, kind, page } = parsed.data;
    const data = await readCashMovements(
      database(),
      salesConfig().SHOPIFY_SALES_STORE_DOMAIN,
      start,
      end,
      page,
      kind,
    );
    const cells: unknown[][] = [
      ["Movimentações Shopify — página exportada", data.page, "de", data.pages],
      ["Data-base", "Processamento da transação", "Fuso", "America/Sao_Paulo"],
      ["Período", start, end, "Filtro", kind],
      ["Gerado em", new Date().toISOString()],
      [
        "Pedidos sem conferência atual",
        data.coverage.unverified,
        "Pedidos com divergência",
        data.coverage.mismatches,
      ],
      [
        "Processamento (ISO)",
        "Pedido",
        "Transação",
        "Tipo",
        "Gateway",
        "Valor",
        "Moeda",
      ],
      ...data.rows.map((row) => [
        row.processed_at,
        row.name,
        row.id,
        row.kind,
        row.gateway || "",
        row.amount,
        row.currency,
      ]),
    ];
    return new Response(
      "\uFEFF" + cells.map((row) => row.map(csvCell).join(";")).join("\r\n"),
      {
        headers: {
          ...headers,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="movimentacoes-${start}-${end}-pagina-${data.page}.csv"`,
        },
      },
    );
  } catch {
    return Response.json(
      { error: "Não foi possível exportar as movimentações." },
      { status: 503, headers },
    );
  }
}
export async function POST(request: Request) {
  const auth = await apiSession(["admin", "gestor"]);
  if (auth.error) return auth.error;
  if (!sameOrigin(request))
    return Response.json(
      { error: "Origem inválida." },
      { status: 403, headers },
    );
  if (!salesReady())
    return Response.json(
      { error: "Integração de vendas indisponível." },
      { status: 503, headers },
    );
  try {
    const db = database();
    await db.query(
      "UPDATE pitterpan_sales_orders SET transactions_attempts=0 WHERE store=$1 AND NOT test AND transactions_version IS DISTINCT FROM updated_at",
      [salesConfig().SHOPIFY_SALES_STORE_DOMAIN],
    );
    await start(salesSync, []);
    await db.query(
      "INSERT INTO pitterpan_admin_events(actor,action) VALUES($1,'sales.transactions.refresh')",
      [auth.session.email],
    );
    return Response.json({ started: true }, { headers });
  } catch {
    return Response.json(
      {
        error:
          "Não foi possível iniciar a conferência. Confira a sincronização antes de repetir.",
      },
      { status: 503, headers },
    );
  }
}
