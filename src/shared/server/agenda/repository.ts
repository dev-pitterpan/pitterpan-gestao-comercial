import {
  calendarOccasions,
  referenceOccasions,
  type OccasionOverride,
} from "../../lib/agenda/occasions.ts";
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import type { SqlClient } from "../database/catalog-repository.ts";
import type { Supplier, Appointment, Note } from "../../lib/agenda/types.ts";
import { mutationSchema } from "../../lib/agenda/validation.ts";
import { agendaSchema } from "./schema.ts";
import { containsPattern } from "../../lib/admin/filters.ts";
export class AgendaError extends Error {
  status: number;
  constructor(message: string, status = 409) {
    super(message);
    this.status = status;
  }
}
export async function ensureAgenda(db: SqlClient) {
  for (const statement of agendaSchema.split(";").filter((s) => s.trim())) {
    await db.query(statement);
  }
}
export type DirectoryQuery = {
  supplierPage?: number;
  supplierSearch?: string;
  notePage?: number;
  noteSearch?: string;
};
const supplierFields =
  "id,code,name,trade_name,state,contact,phone,email,catalog_url,revision,updated_at::text";
const folded = (expression: string) =>
  `translate(lower(${expression}),'áàâãäåéèêëíìîïóòôõöúùûüçñ','aaaaaaeeeeiiiiooooouuuucn')`;
const searchTerm = (value = "") =>
  value.trim()
    ? containsPattern(
        value
          .trim()
          .slice(0, 200)
          .normalize("NFD")
          .replace(/\p{Diacritic}/gu, ""),
      )
    : "";
const supplierSearchSql = `($1='' OR ${folded("concat_ws(' ',name,trade_name,code,state,contact)")} ILIKE $1)`;
export async function searchSuppliers(
  db: SqlClient,
  search = "",
  id: string | null = null,
) {
  return (
    await db.query<Supplier>(
      `SELECT ${supplierFields} FROM pitterpan_suppliers
    WHERE ${supplierSearchSql} OR id=$2::uuid ORDER BY (id=$2::uuid) DESC NULLS LAST,name,code,id LIMIT 20`,
      [searchTerm(search), id],
    )
  ).rows;
}
export async function readWorkspace(
  db: SqlClient,
  start: string,
  end: string,
  options: DirectoryQuery = {},
) {
  const supplierTerm = searchTerm(options.supplierSearch);
  const noteTerm = searchTerm(options.noteSearch);
  const notesWhere = `($1='' OR ${folded("concat_ws(' ',n.title,n.body,s.name,s.trade_name)")} ILIKE $1)`;
  const [supplierCount, noteCount] = await Promise.all([
    db.query<{ total: string }>(
      `SELECT count(*)::text AS total FROM pitterpan_suppliers WHERE ${supplierSearchSql}`,
      [supplierTerm],
    ),
    db.query<{ total: string }>(
      `SELECT count(*)::text AS total FROM pitterpan_supplier_notes n LEFT JOIN pitterpan_suppliers s ON s.id=n.supplier_id WHERE ${notesWhere}`,
      [noteTerm],
    ),
  ]);
  function paging(count: string, requested: number | undefined, size: number) {
    const total = Number(count),
      pages = Math.max(1, Math.ceil(total / size));
    return {
      total,
      pages,
      page: Math.max(1, Math.min(pages, Math.floor(requested || 1))),
      size,
    };
  }
  const supplierPaging = paging(
    supplierCount.rows[0].total,
    options.supplierPage,
    10,
  );
  const notePaging = paging(noteCount.rows[0].total, options.notePage, 20);
  const [suppliers, appointments, notes, dates] = await Promise.all([
    db.query<Supplier>(
      `SELECT ${supplierFields} FROM pitterpan_suppliers WHERE ${supplierSearchSql} ORDER BY name,code,id LIMIT 10 OFFSET $2`,
      [supplierTerm, (supplierPaging.page - 1) * 10],
    ),
    db.query<Appointment>(
      "SELECT id,supplier_id,title,starts_at::text,ends_at::text,status,location,video_url,description,owner,revision FROM pitterpan_appointments WHERE starts_at < $2::timestamptz AND ends_at > $1::timestamptz ORDER BY starts_at,id",
      [start, end],
    ),
    db.query<Note>(
      `SELECT n.id,n.supplier_id,n.title,n.body,n.owner,n.revision,n.updated_at::text
      FROM pitterpan_supplier_notes n LEFT JOIN pitterpan_suppliers s ON s.id=n.supplier_id WHERE ${notesWhere}
      ORDER BY n.updated_at DESC,n.id LIMIT 20 OFFSET $2`,
      [noteTerm, (notePaging.page - 1) * 20],
    ),
    db.query<OccasionOverride>(
      "SELECT id,title,event_date::text,kind,notes,hidden,revision FROM pitterpan_calendar_dates WHERE event_date>=$1::date AND event_date<$2::date ORDER BY event_date,id",
      [start.slice(0, 10), end.slice(0, 10)],
    ),
  ]);
  const linkedIds = [
    ...new Set(
      [...appointments.rows, ...notes.rows].flatMap((row) =>
        row.supplier_id ? [row.supplier_id] : [],
      ),
    ),
  ];
  const related = linkedIds.length
    ? await db.query<Supplier>(
        `SELECT ${supplierFields} FROM pitterpan_suppliers WHERE id=ANY($1::uuid[])`,
        [linkedIds],
      )
    : { rows: [] };
  return {
    dates: calendarOccasions(
      start.slice(0, 10),
      new Date(Date.parse(end) - 86400000).toISOString().slice(0, 10),
      dates.rows,
    ),
    suppliers: suppliers.rows.map((row) => ({
      ...row,
      updated_at: new Date(row.updated_at).toISOString(),
    })),
    relatedSuppliers: related.rows,
    appointments: appointments.rows.map((row) => ({
      ...row,
      starts_at: new Date(row.starts_at).toISOString(),
      ends_at: new Date(row.ends_at).toISOString(),
    })),
    notes: notes.rows.map((row) => ({
      ...row,
      updated_at: new Date(row.updated_at).toISOString(),
    })),
    paging: { suppliers: supplierPaging, notes: notePaging },
  };
}
export async function saveWorkspace(
  db: SqlClient,
  raw: z.infer<typeof mutationSchema>,
  actor: string,
) {
  const input = mutationSchema.parse(raw);
  await db.query("BEGIN");
  try {
    // Serializes writes across instances, including import and overlap checks.
    await db.query("SELECT pg_advisory_xact_lock(81643002)");
    if (input.entity === "date") {
      const value = input.data;
      const id = value.id || randomUUID();
      if (id.startsWith("ref-")) {
        const reference = referenceOccasions(Number(id.split("-")[1])).find(
          (row) => row.id === id,
        );
        if (!reference)
          throw new AgendaError("Referência de data inválida.", 400);
      }
      const current = (
        await db.query<{ revision: number }>(
          "SELECT revision FROM pitterpan_calendar_dates WHERE id=$1 FOR UPDATE",
          [id],
        )
      ).rows[0];
      if ((current?.revision || 0) !== (input.revision || 0))
        throw new AgendaError(
          "Esta data foi alterada por outra pessoa. Reabra antes de salvar.",
        );
      await db.query(
        `INSERT INTO pitterpan_calendar_dates(id,title,event_date,kind,notes,hidden) VALUES($1,$2,$3,$4,$5,$6)
        ON CONFLICT(id) DO UPDATE SET title=EXCLUDED.title,event_date=EXCLUDED.event_date,kind=EXCLUDED.kind,notes=EXCLUDED.notes,hidden=EXCLUDED.hidden,revision=pitterpan_calendar_dates.revision+1,updated_at=now()`,
        [
          id,
          value.title,
          value.event_date,
          value.kind,
          value.notes,
          value.hidden,
        ],
      );
      await db.query(
        "INSERT INTO pitterpan_agenda_events(actor,action,entity_id) VALUES($1,'date.saved',$2)",
        [actor, id],
      );
      await db.query("COMMIT");
      return { id };
    }
    if (input.entity === "import") {
      const existing = await db.query<{ code: string }>(
        "SELECT code FROM pitterpan_suppliers WHERE code=ANY($1::text[])",
        [input.data.map((row) => row.code)],
      );
      const updated = existing.rows.length;
      const added = input.data.length - updated;
      await db.query(
        `INSERT INTO pitterpan_suppliers(id,code,name,trade_name,state)
        SELECT id,code,name,trade_name,state FROM jsonb_to_recordset($1::jsonb)
        AS x(id uuid,code text,name text,trade_name text,state text)
        ON CONFLICT(code) DO UPDATE SET name=EXCLUDED.name,trade_name=EXCLUDED.trade_name,state=EXCLUDED.state,
        revision=pitterpan_suppliers.revision+1,updated_at=now()`,
        [
          JSON.stringify(
            input.data.map((row) => ({ id: randomUUID(), ...row })),
          ),
        ],
      );
      await db.query(
        "INSERT INTO pitterpan_agenda_events(actor,action,entity_id) VALUES($1,'supplier.imported',$2)",
        [actor, String(input.data.length)],
      );
      await db.query("COMMIT");
      return { added, updated };
    }
    const id = input.id || randomUUID();
    const data = input.data;
    const tables = {
      supplier: "pitterpan_suppliers",
      appointment: "pitterpan_appointments",
      note: "pitterpan_supplier_notes",
    } as const;
    const table = tables[input.entity];
    let existing: { owner?: string; revision: number } | undefined;
    if (input.id) {
      existing = (
        await db.query<{ owner?: string; revision: number }>(
          `SELECT * FROM ${table} WHERE id=$1 FOR UPDATE`,
          [id],
        )
      ).rows[0];
      if (!existing) throw new AgendaError("Registro não encontrado.", 404);
      if (input.revision !== existing.revision)
        throw new AgendaError(
          "Este registro foi alterado por outra pessoa. Reabra antes de salvar.",
        );
    }
    if (input.entity === "appointment" && input.data.status === "scheduled") {
      const v = input.data;
      const conflict = await db.query(
        "SELECT id FROM pitterpan_appointments WHERE id<>$1 AND owner=$2 AND status='scheduled' AND starts_at<$4::timestamptz AND ends_at>$3::timestamptz LIMIT 1",
        [id, existing?.owner || actor, v.starts_at, v.ends_at],
      );
      if (conflict.rows.length)
        throw new AgendaError(
          "Já há um compromisso deste responsável nesse horário. Escolha outro horário.",
        );
    }
    const fields = Object.keys(data);
    const values = Object.values(data);
    if (input.id) {
      await db.query(
        `UPDATE ${table} SET ${fields.map((f, i) => `${f}=$${i + 2}`).join(",")},revision=revision+1,updated_at=now() WHERE id=$1`,
        [id, ...values],
      );
    } else {
      const owner = input.entity === "supplier" ? [] : [actor];
      const columns = ["id", ...fields, ...(owner.length ? ["owner"] : [])];
      await db.query(
        `INSERT INTO ${table}(${columns.join(",")}) VALUES(${columns.map((_, i) => `$${i + 1}`).join(",")})`,
        [id, ...values, ...owner],
      );
    }
    await db.query(
      "INSERT INTO pitterpan_agenda_events(actor,action,entity_id) VALUES($1,$2,$3)",
      [actor, `${input.entity}.${input.id ? "updated" : "created"}`, id],
    );
    await db.query("COMMIT");
    return { id };
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}
