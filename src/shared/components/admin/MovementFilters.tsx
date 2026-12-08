"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import DateRangePicker from "./DateRangePicker";
import HeaderFilterGroup from "./HeaderFilterGroup";
export default function MovementFilters({
  start,
  end,
  kind,
}: {
  start: string;
  end: string;
  kind: string;
}) {
  const pathname = usePathname(),
    router = useRouter(),
    source = useSearchParams();
  function update(values: Record<string, string>) {
    const params = new URLSearchParams(source);
    params.delete("page");
    for (const [key, value] of Object.entries(values)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    router.push(`${pathname}?${params}`, { scroll: false });
  }
  return (
    <>
      <HeaderFilterGroup
        inline
        label="Movimentação"
        activeCount={kind === "all" ? 0 : 1}
      >
        {[
          ["all", "Todas as movimentações"],
          ["in", "Recebimentos"],
          ["out", "Reembolsos"],
        ].map(([value, label]) => (
          <label key={value}>
            <input
              type="radio"
              name="movement-kind"
              checked={kind === value}
              onChange={() => update({ kind: value })}
            />{" "}
            {label}
          </label>
        ))}
      </HeaderFilterGroup>
      <span className="admin-sr-only">Período da movimentação</span>
      <DateRangePicker
        value={{ start, end }}
        onChange={(range) => update(range)}
      />
    </>
  );
}
