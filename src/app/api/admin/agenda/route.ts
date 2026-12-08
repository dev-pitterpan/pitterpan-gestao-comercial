import { readJsonBody } from "@shared/server/http/body";
import { apiSession, sameOrigin } from "@shared/server/auth/session";
import { database } from "@shared/server/database/client";
import {
  AgendaError,
  readWorkspace,
  saveWorkspace,
} from "@shared/server/agenda/repository";
import { requireTables } from "@shared/server/database/migrations";
import { mutationSchema } from "@shared/lib/agenda/validation";
import { calendarDate, shiftDate } from "@shared/lib/admin/date-range";
import { z } from "zod";
const headers = { "Cache-Control": "no-store" };
async function connection() {
  if (!process.env.DATABASE_URL) throw new Error("database");
  const db = await database().connect();
  try {
    await requireTables(db, [
      "pitterpan_suppliers",
      "pitterpan_appointments",
      "pitterpan_supplier_notes",
      "pitterpan_calendar_dates",
    ]);
    return db;
  } catch (e) {
    db.release();
    throw e;
  }
}
export async function GET(request: Request) {
  const auth = await apiSession(["admin", "gestor"]);
  if (auth.error) return auth.error;
  const params = new URL(request.url).searchParams;
  const directory = z
    .object({
      supplierPage: z.coerce.number().int().min(1).max(100000).default(1),
      notePage: z.coerce.number().int().min(1).max(100000).default(1),
      supplierSearch: z.string().max(200).default(""),
      noteSearch: z.string().max(200).default(""),
    })
    .safeParse(Object.fromEntries(params));
  if (!directory.success)
    return Response.json(
      { error: "Filtros de agenda inválidos." },
      { status: 400, headers },
    );
  const start = calendarDate.safeParse(params.get("start")),
    end = calendarDate.safeParse(params.get("end"));
  if (
    !start.success ||
    !end.success ||
    start.data > end.data ||
    Date.parse(end.data) - Date.parse(start.data) > 93 * 86400000
  )
    return Response.json(
      { error: "Escolha até 93 dias." },
      { status: 400, headers },
    );
  const db = await connection().catch(() => null);
  if (!db)
    return Response.json(
      {
        error:
          "Não foi possível preparar a agenda. Verifique o banco e tente novamente.",
      },
      { status: 503, headers },
    );
  try {
    return Response.json(
      await readWorkspace(
        db,
        `${start.data}T00:00:00-03:00`,
        `${shiftDate(end.data, 1)}T00:00:00-03:00`,
        directory.data,
      ),
      { headers },
    );
  } catch {
    return Response.json(
      { error: "Não foi possível carregar a agenda." },
      { status: 503, headers },
    );
  } finally {
    db.release();
  }
}
export async function POST(request: Request) {
  const auth = await apiSession(["admin", "gestor"]);
  if (auth.error) return auth.error;
  if (!sameOrigin(request))
    return Response.json(
      { error: "Solicitação inválida." },
      { status: 403, headers },
    );
  const body = await readJsonBody(request, 1500000);
  if (body.response) return body.response;
  const input = mutationSchema.safeParse(body.value);
  if (!input.success)
    return Response.json(
      { error: input.error.issues[0]?.message || "Confira os dados." },
      { status: 400, headers },
    );
  const db = await connection().catch(() => null);
  if (!db)
    return Response.json(
      { error: "Banco indisponível." },
      { status: 503, headers },
    );
  try {
    return Response.json(
      await saveWorkspace(db, input.data, auth.session.email),
      { headers },
    );
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof AgendaError
            ? error.message
            : (error as { code?: string }).code === "23505"
              ? "Este código de fornecedor já existe."
              : "Não foi possível salvar. Confira os dados e tente novamente.",
      },
      { status: error instanceof AgendaError ? error.status : 409, headers },
    );
  } finally {
    db.release();
  }
}
