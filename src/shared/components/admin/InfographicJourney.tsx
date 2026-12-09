"use client";
import { useState } from "react";
import type { AnalyticsTable } from "../../server/sales/analytics";
import { chartNumber } from "../../lib/admin/infographic";
import { chartPalette } from "../../lib/admin/chart-style";
import { sessionProgress } from "../../lib/admin/circular-chart";
import ProgressRing from "./ProgressRing";
export default function InfographicJourney({
  table,
}: {
  table: AnalyticsTable;
}) {
  const stages = [
    ["sessions", "Sessões"],
    ["sessions_with_cart_additions", "Adicionaram ao carrinho"],
    ["sessions_that_reached_checkout", "Chegaram ao checkout"],
    ["sessions_that_completed_checkout", "Concluíram a compra"],
  ];
  const values = stages.map(([key]) => chartNumber(table.rows[0]?.[key]));
  const progress = sessionProgress(values);
  const [selected, setSelected] = useState(3);
  const number = (value: number | null) =>
    value === null ? "Não informado" : value.toLocaleString("pt-BR");
  return (
    <div
      className="erp-session-journey"
      role="group"
      aria-label="Funil de conversão das sessões"
    >
      <header>
        <span>Da visita à compra</span>
        <small>Base: {number(values[0])} sessões</small>
      </header>
      <div className="erp-journey-stages">
        {stages.map(([, label], index) => (
          <button
            type="button"
            key={label}
            aria-pressed={selected === index}
            onClick={() => setSelected(index)}
            onFocus={() => setSelected(index)}
          >
            <span className="erp-journey-step">
              {String(index + 1).padStart(2, "0")}
            </span>
            <ProgressRing
              value={progress[index]}
              color={chartPalette[index]}
              label={label}
            />
            <span className="erp-journey-label">{label}</span>
            <strong>{number(values[index])}</strong>
          </button>
        ))}
      </div>
      <div className="erp-journey-reading" role="status">
        <span>{stages[selected][1]}</span>
        <strong>{number(values[selected])}</strong>
        <small>
          {progress[selected] === null
            ? "Proporção sem base válida"
            : `${progress[selected]!.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% das sessões`}
        </small>
      </div>
      <p className="erp-chart-note">
        Cada círculo usa o total de sessões como base. As etapas se sobrepõem e
        seus percentuais não devem ser somados. Valores ausentes ou
        inconsistentes não geram uma proporção.
      </p>
    </div>
  );
}
