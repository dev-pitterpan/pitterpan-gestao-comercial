"use client";
import { useEffect, useState } from "react";
import type { Supplier } from "../../../lib/agenda/types";
export type Save = (
  entity: "supplier" | "appointment" | "note" | "import" | "date",
  data: unknown,
  id?: string,
  revision?: number,
) => Promise<boolean>;
export function SupplierPicker({
  suppliers,
  value,
  onChange,
}: {
  suppliers: Supplier[];
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [remote, setRemote] = useState<Supplier[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!open && !value) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ q: search });
        if (value) params.set("id", value);
        const response = await fetch(`/api/admin/agenda/suppliers/?${params}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok)
          throw Error(
            "Não foi possível buscar os fornecedores. Tente novamente.",
          );
        const data = await response.json();
        if (!controller.signal.aborted) setRemote(data.suppliers);
      } catch (error) {
        if (!controller.signal.aborted)
          setError(
            error instanceof Error ? error.message : "Falha de consulta.",
          );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search, open, value]);
  const choices = [
    ...new Map([...suppliers, ...remote].map((row) => [row.id, row])).values(),
  ];
  const selected = choices.find((s) => s.id === value);
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  const matches = choices
    .filter((s) =>
      normalize(`${s.name} ${s.trade_name} ${s.code}`).includes(
        normalize(search),
      ),
    )
    .slice(0, 20);
  return (
    <div
      className="agenda-supplier-picker"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <label>
        Fornecedor <small>(opcional)</small>
        <input
          value={
            open
              ? search
              : selected
                ? `${selected.code} · ${selected.name}`
                : ""
          }
          placeholder="Buscar por nome ou código"
          onFocus={() => {
            setSearch("");
            setOpen(true);
          }}
          onChange={(e) => {
            setSearch(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
        />
      </label>
      {open && (
        <div className="agenda-picker-results">
          <button
            type="button"
            onClick={() => {
              onChange(null);
              setOpen(false);
            }}
          >
            Sem fornecedor vinculado
          </button>
          {matches.map((s) => (
            <button
              type="button"
              key={s.id}
              onClick={() => {
                onChange(s.id);
                setOpen(false);
              }}
            >
              {s.code} · {s.name}
            </button>
          ))}
          {loading && <p role="status">Buscando fornecedores…</p>}
          {error && <p role="alert">{error}</p>}
          {!loading && !error && !matches.length && (
            <p>Nenhum fornecedor encontrado.</p>
          )}
        </div>
      )}
    </div>
  );
}
export function WhatsAppIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.4-4.1A8 8 0 1 1 20 11.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M8.2 7.5c-.8.4-.6 1.9.2 3.3 1 1.7 3.6 3.8 5.6 3.9 1.3.1 2-.8 1.8-1.5l-2-1-1 .9c-1.4-.5-2.7-1.7-3.2-3l.6-.9-.8-1.7Z"
        fill="currentColor"
      />
    </svg>
  );
}
