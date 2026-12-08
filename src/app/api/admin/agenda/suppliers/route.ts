import { z } from "zod";
import { apiSession } from "@shared/server/auth/session";
import { database } from "@shared/server/database/client";
import { searchSuppliers } from "@shared/server/agenda/repository";
const headers = { "Cache-Control": "no-store" };
export async function GET(request: Request) {
  const auth = await apiSession(["admin", "gestor"]);
  if (auth.error) return auth.error;
  const params = new URL(request.url).searchParams;
  const parsed = z
    .object({ q: z.string().max(200).default(""), id: z.uuid().optional() })
    .safeParse(Object.fromEntries(params));
  if (!parsed.success)
    return Response.json(
      { error: "Busca inválida." },
      { status: 400, headers },
    );
  try {
    return Response.json(
      {
        suppliers: await searchSuppliers(
          database(),
          parsed.data.q,
          parsed.data.id,
        ),
      },
      { headers },
    );
  } catch {
    return Response.json(
      { error: "Não foi possível consultar os fornecedores." },
      { status: 503, headers },
    );
  }
}
