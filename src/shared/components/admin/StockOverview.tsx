"use client";

import Link from "next/link";
import InfographicRanking from "./InfographicRanking";
import { chartColors } from "../../lib/admin/chart-style";
import type { AdminSummary } from "../../server/admin/repository";

const number = (value: number) => value.toLocaleString("pt-BR");
export default function StockOverview({
  summary,
  low,
}: {
  summary: AdminSummary | null;
  low: number;
}) {
  if (!summary)
    return (
      <p className="admin-inline-note">
        O resumo do estoque ficará disponível após a importação.
      </p>
    );
  const segments = [
    {
      label: "Acima do estoque baixo",
      value: Math.max(
        0,
        summary.variants - summary.low - summary.out - summary.unknown,
      ),
      color: chartColors.teal,
      href: "/gestor/estoque/?stock=above",
    },
    {
      label: "Estoque baixo",
      value: summary.low,
      color: chartColors.amber,
      href: "/gestor/estoque/?stock=low",
    },
    {
      label: "Sem estoque",
      value: summary.out,
      color: chartColors.coral,
      href: "/gestor/estoque/?stock=out",
    },
    {
      label: "Não informado",
      value: summary.unknown,
      color: chartColors.slate,
      href: "/gestor/estoque/?stock=unknown",
    },
  ];
  return (
    <div className="infographic-stock">
      <InfographicRanking
        items={segments}
        label="Variantes por situação de estoque"
        format={(value) => (value === null ? "Não informado" : number(value))}
      />
      <p className="admin-inline-note">
        Baixo: de 1 a {low} unidades por variante. Quantidades da última
        publicação do catálogo.
      </p>
      <Link className="admin-text-link" href="/gestor/estoque/">
        Explorar estoque completo →
      </Link>
    </div>
  );
}
