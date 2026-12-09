"use client";
import { useState } from "react";
import Link from "next/link";
import { ChartPie, CircleDashed, ChartBar } from "lucide-react";
import TablePagination from "./TablePagination";
import DistributionChart from "./DistributionChart";
import { chartPalette } from "../../lib/admin/chart-style";
import { distribution, chartDomain } from "../../lib/admin/infographic";
import type { CircularItem } from "../../lib/admin/circular-chart";
export type RankingItem = CircularItem;
export default function InfographicRanking({
  items,
  label,
  format,
  initial,
  participation = true,
}: {
  items: RankingItem[];
  label: string;
  format: (value: number | null) => string;
  initial?: "comparison" | "share";
  participation?: boolean;
}) {
  const eligible =
    participation &&
    items.every(
      (item) =>
        item.value !== null && Number.isFinite(item.value) && item.value >= 0,
    );
  const [requested, setPage] = useState(1),
    [mode, setMode] = useState<"donut" | "pie" | "bars">(
      initial === "comparison" || !eligible ? "bars" : "donut",
    );
  const view = eligible ? mode : "bars";
  const pages = Math.max(1, Math.ceil(items.length / 8)),
    page = Math.min(requested, pages),
    start = (page - 1) * 8,
    rows = items.slice(start, start + 8);
  const shares = distribution(items.map((row) => row.value));
  const domain = chartDomain(items.map((row) => row.value));
  const range = domain.high - domain.low || 1,
    baseline = (100 * (0 - domain.low)) / range;
  const pagination =
    items.length > 8 ? (
      <TablePagination
        label="Páginas dos grupos do gráfico"
        page={page}
        pages={pages}
        range={`${start + 1}–${Math.min(start + 8, items.length)} de ${items.length} grupos`}
        onPageChange={setPage}
      />
    ) : null;
  return (
    <div className="erp-ranking erp-chart-v2" role="group" aria-label={label}>
      <div className="erp-distribution-toolbar">
        <span>{label}</span>
        <div
          className="erp-chart-switch"
          role="group"
          aria-label="Visualização dos grupos"
        >
          {participation && (
            <>
              <button
                type="button"
                disabled={!eligible}
                aria-pressed={view === "donut"}
                onClick={() => setMode("donut")}
              >
                <CircleDashed size={13} />
                Rosca
              </button>
              <button
                type="button"
                disabled={!eligible}
                aria-pressed={view === "pie"}
                onClick={() => setMode("pie")}
              >
                <ChartPie size={13} />
                Pizza
              </button>
            </>
          )}
          <button
            type="button"
            aria-pressed={view === "bars"}
            onClick={() => setMode("bars")}
          >
            <ChartBar size={13} />
            Barras
          </button>
        </div>
      </div>
      {!items.length ? (
        <p className="infographic-empty">Nenhum resultado disponível.</p>
      ) : view !== "bars" ? (
        <>
          <DistributionChart
            items={items}
            label={`${label} · distribuição`}
            format={format}
            mode={view}
            controls={false}
          />
          <details className="erp-chart-data erp-group-values">
            <summary>Ver valores por grupo</summary>
            <div className="admin-table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Grupo</th>
                    <th>Valor</th>
                    <th>Participação</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((item, i) => (
                    <tr key={`${start + i}-${item.label}`}>
                      <td>
                        {item.href ? (
                          <Link href={item.href}>{item.label}</Link>
                        ) : (
                          item.label
                        )}
                      </td>
                      <td>{format(item.value)}</td>
                      <td>
                        {shares.shares[start + i] === null
                          ? "—"
                          : `${shares.shares[start + i]!.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination}
          </details>
        </>
      ) : (
        <>
          <ol start={start + 1} className="erp-ranking-list">
            {rows.map((item, i) => {
              const position =
                item.value === null
                  ? null
                  : (100 * (item.value - domain.low)) / range;
              return (
                <li
                  key={`${start + i}-${item.label}`}
                  tabIndex={0}
                  title={`${item.label}: ${format(item.value)}`}
                >
                  <div className="erp-ranking-label">
                    <span className="erp-ranking-number">
                      {String(start + i + 1).padStart(2, "0")}
                    </span>
                    {item.href ? (
                      <Link href={item.href}>{item.label}</Link>
                    ) : (
                      <span>{item.label}</span>
                    )}
                    <strong>{format(item.value)}</strong>
                  </div>
                  <div className="erp-ranking-track" aria-hidden="true">
                    <i
                      className="erp-ranking-baseline"
                      style={{ left: `${baseline}%` }}
                    />
                    {position !== null && (
                      <i
                        className="erp-ranking-fill"
                        style={{
                          left: `${Math.min(position, baseline)}%`,
                          width: `${Math.abs(position - baseline)}%`,
                          background:
                            (item.value ?? 0) < 0
                              ? "var(--erp-danger)"
                              : item.color ||
                                chartPalette[(start + i) % chartPalette.length],
                        }}
                      />
                    )}
                  </div>
                  <small>
                    {item.detail ||
                      (item.value === null
                        ? "Sem dados"
                        : !participation || shares.shares[start + i] === null
                          ? "Valor informado"
                          : `${shares.shares[start + i]!.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% dos grupos retornados`)}
                  </small>
                </li>
              );
            })}
          </ol>
          {pagination}
        </>
      )}
      <p className="erp-chart-note">
        {participation
          ? "Percentuais consideram todos os grupos retornados. Valores ausentes e negativos permanecem identificados."
          : "Comparação de valores na mesma escala. Esta métrica não representa uma participação."}
      </p>
    </div>
  );
}
