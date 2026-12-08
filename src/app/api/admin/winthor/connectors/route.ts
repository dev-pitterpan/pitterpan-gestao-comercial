import { z } from "zod";
import { apiSession, sameOrigin } from "@shared/server/auth/session";
import { database } from "@shared/server/database/client";
import { readJsonBody } from "@shared/server/http/body";
import {
  createConnector,
  revokeConnector,
} from "@shared/server/winthor/repository";
const headers = { "Cache-Control": "no-store" };
async function change(request: Request, remove: boolean) {
  const auth = await apiSession(["admin"]);
  if (auth.error) return auth.error;
  if (!sameOrigin(request))
    return Response.json(
      { error: "Origem inválida." },
      { status: 403, headers },
    );
  if (!process.env.DATABASE_URL)
    return Response.json(
      { error: "Banco indisponível." },
      { status: 503, headers },
    );
  let name = "";
  if (!remove) {
    const body = await readJsonBody(request, 2048);
    if (body.response) return body.response;
    const parsed = z
      .object({ name: z.string().trim().min(2).max(80) })
      .strict()
      .safeParse(body.value);
    if (!parsed.success)
      return Response.json(
        { error: "Informe o nome do computador." },
        { status: 400, headers },
      );
    name = parsed.data.name;
  }
  const client = await database()
    .connect()
    .catch(() => null);
  if (!client)
    return Response.json(
      { error: "Banco de integração indisponível." },
      { status: 503, headers },
    );
  try {
    const result = remove
      ? await revokeConnector(client, auth.session.email)
      : await createConnector(client, name, auth.session.email);
    return Response.json(result ?? { revoked: true }, { headers });
  } catch {
    return Response.json(
      { error: "Não foi possível configurar o conector." },
      { status: 503, headers },
    );
  } finally {
    client.release();
  }
}
export const POST = (request: Request) => change(request, false);
export const DELETE = (request: Request) => change(request, true);
