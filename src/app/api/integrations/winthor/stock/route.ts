import { database } from "@shared/server/database/client";
import { readJsonBody } from "@shared/server/http/body";
import { stockMessage } from "@shared/server/winthor/contract";
import { ingestStock, WinthorError } from "@shared/server/winthor/repository";
export const maxDuration = 60;
const headers = { "Cache-Control": "no-store" };
export async function POST(request: Request) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!token)
    return Response.json(
      { error: "Conector não autorizado." },
      { status: 401, headers },
    );
  if (!process.env.DATABASE_URL)
    return Response.json(
      { error: "Integração indisponível." },
      { status: 503, headers },
    );
  const body = await readJsonBody(request, 700000);
  if (body.response) return body.response;
  const parsed = stockMessage.safeParse(body.value);
  if (!parsed.success)
    return Response.json(
      { error: "Formato do lote inválido." },
      { status: 400, headers },
    );
  const client = await database()
    .connect()
    .catch(() => null);
  if (!client)
    return Response.json(
      { error: "Banco de integração indisponível." },
      { status: 503, headers },
    );
  try {
    return Response.json(await ingestStock(client, token, parsed.data), {
      headers,
    });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof WinthorError
            ? error.message
            : "O lote não foi aceito. Confira a origem; a versão publicada foi preservada.",
      },
      { status: error instanceof WinthorError ? error.status : 503, headers },
    );
  } finally {
    client.release();
  }
}
