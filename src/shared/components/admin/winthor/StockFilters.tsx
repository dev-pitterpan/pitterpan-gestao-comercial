"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { RefreshCw } from "lucide-react";
import HeaderFilterGroup from "../HeaderFilterGroup";
export function StockRefresh() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="admin-button"
      disabled={pending}
      onClick={() => start(() => router.refresh())}
    >
      <RefreshCw size={15} />
      {pending ? "Atualizando…" : "Atualizar tela"}
    </button>
  );
}
export default function StockFilters({
  branches,
  branch,
  stock,
  situation,
}: {
  branches: { code: string; name: string }[];
  branch: string;
  stock: string;
  situation: string;
}) {
  const path = usePathname(),
    router = useRouter(),
    source = useSearchParams();
  const [pending, start] = useTransition();
  function update(key: string, value: string) {
    const params = new URLSearchParams(source);
    params.delete("page");
    if (value) params.set(key, value);
    else params.delete(key);
    start(() => router.push(`${path}?${params}`, { scroll: false }));
  }
  const groups = [
    {
      key: "branch",
      label: "Filial",
      value: branch,
      options: [
        ["", "Todas as filiais"],
        ...branches.map((b) => [b.code, `${b.code} · ${b.name}`]),
      ],
    },
    {
      key: "stock",
      label: "Saldo",
      value: stock,
      options: [
        ["", "Todos os saldos"],
        ["positive", "Saldo positivo"],
        ["zero", "Saldo zero"],
        ["negative", "Saldo negativo"],
        ["unknown", "Saldo não informado"],
      ],
    },
    {
      key: "situation",
      label: "Cadastro",
      value: situation,
      options: [
        ["", "Todas as situações"],
        ["discontinued", "Fora de linha"],
        ["blocked", "Com bloqueio informado"],
        ["excluded", "Excluídos no cadastro"],
      ],
    },
  ];
  return (
    <>
      {groups.map((group) => (
        <HeaderFilterGroup
          key={group.key}
          inline
          label={group.label}
          activeCount={group.value ? 1 : 0}
          activeValue={
            group.options.find(([value]) => value === group.value)?.[1]
          }
        >
          {group.options.map(([value, label]) => (
            <label key={value}>
              <input
                type="radio"
                name={`winthor-${group.key}`}
                checked={group.value === value}
                disabled={pending}
                onChange={() => update(group.key, value)}
              />
              {label}
            </label>
          ))}
        </HeaderFilterGroup>
      ))}
      <span className="admin-sr-only" role="status">
        {pending ? "Aplicando filtros" : ""}
      </span>
    </>
  );
}
