import { z } from "zod";
import { start } from "workflow/api";
import { apiSession, sameOrigin } from "@shared/server/auth/session";
import { operationalRoles } from "@shared/server/auth/crypto";
import { readJsonBody } from "@shared/server/http/body";
import { database } from "@shared/server/database/client";
import { salesConfig, salesReady } from "@shared/server/sales/config";
import { salesSync } from "@shared/workflows/sales-sync";

export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store" };
const bodySchema = z.object({
  deliveryIds: z.array(z.string().min(8).max(128)).min(1).max(50),
});

export async function GET() {
  const auth = await apiSession(operationalRoles);
  if (auth.error) return auth.error;
  if (!salesReady())
    return Response.json(
      { error: "Integração de vendas indisponível." },
      { status: 503, headers },
    );
  try {
    const result = await database().query<{
      delivery_id: string;
      topic: string;
      order_id: string;
      attempts: number;
      received_at: string;
      last_error: string | null;
      last_error_at: string | null;
    }>(
      `SELECT delivery_id,topic,order_id,attempts,received_at::text,last_error,last_error_at::text
       FROM pitterpan_sales_inbox WHERE store=$1 AND done_at IS NULL AND attempts>=10
       ORDER BY last_error_at DESC NULLS LAST,received_at LIMIT 50`,
      [salesConfig().SHOPIFY_SALES_STORE_DOMAIN],
    );
    return Response.json({ events: result.rows }, { headers });
  } catch {
    return Response.json(
      { error: "Não foi possível consultar os eventos." },
      { status: 503, headers },
    );
  }
}

export async function POST(request: Request) {
  const auth = await apiSession(operationalRoles);
  if (auth.error) return auth.error;
  if (!sameOrigin(request))
    return Response.json(
      { error: "Origem não autorizada." },
      { status: 403, headers },
    );
  if (!salesReady())
    return Response.json(
      { error: "Integração de vendas indisponível." },
      { status: 503, headers },
    );
  const body = await readJsonBody(request);
  if (body.response) return body.response;
  const parsed = bodySchema.safeParse(body.value);
  if (!parsed.success)
    return Response.json(
      { error: "Selecione eventos válidos para reprocessar." },
      { status: 400, headers },
    );
  try {
    const result = await database().query(
      `UPDATE pitterpan_sales_inbox SET attempts=0,retry_at=now(),last_error=NULL,last_error_at=NULL
       WHERE store=$1 AND delivery_id=ANY($2::text[]) AND done_at IS NULL AND attempts>=10
       RETURNING delivery_id`,
      [
        salesConfig().SHOPIFY_SALES_STORE_DOMAIN,
        [...new Set(parsed.data.deliveryIds)],
      ],
    );
    if (result.rows.length) await start(salesSync, []);
    return Response.json({ requeued: result.rows.length }, { headers });
  } catch {
    return Response.json(
      { error: "Não foi possível iniciar o reprocessamento." },
      { status: 503, headers },
    );
  }
}
