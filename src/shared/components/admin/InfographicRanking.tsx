"use client";
import { useState } from "react";
import Link from "next/link";
import TablePagination from "./TablePagination";
import { chartPalette } from "../../lib/admin/chart-style";
import { distribution, chartDomain } from "../../lib/admin/infographic";
export type RankingItem = {
  label: string;
  value: number | null;
  detail?: string;
  href?: string;
  color?: string;
};
export default function InfographicRanking({
  items,
  label,
  format,
  initial = "comparison",
  participation = true,
}: {
  items: RankingItem[];
  label: string;
  format: (value: number | null) => string;
  initial?: "comparison" | "share";
  participation?: boolean;
}) {
  const [requested, setPage] = useState(1),
    [mode, setMode] = useState(initial);
  const pages = Math.max(1, Math.ceil(items.length / 8)),
    page = Math.min(requested, pages),
    start = (page - 1) * 8,
    rows = items.slice(start, start + 8);
  const shares = distribution(items.map((row) => row.value)),
    isShare = participation && mode === "share" && shares.valid;
  const domain = chartDomain(items.map((row) => row.value));
  const range = domain.high - domain.low || 1,
    baseline = isShare ? 0 : (100 * (0 - domain.low)) / range;
  return (
    <div className="erp-ranking" role="group" aria-label={label}>
      <div className="infographic-tools">
        <span className="infographic-kicker">{label}</span>
        {participation && (
          <div
            className="erp-chart-switch"
            role="group"
            aria-label="Leitura da distribuição"
          >
            <button
              type="button"
              aria-pressed={!isShare}
              onClick={() => setMode("comparison")}
            >
              Valores
            </button>
            <button
              type="button"
              aria-pressed={isShare}
              disabled={!shares.valid}
              onClick={() => setMode("share")}
            >
              Participação
            </button>
          </div>
        )}
      </div>
      {!items.length ? (
        <p className="infographic-empty">Nenhum resultado disponível.</p>
      ) : (
        <ol start={start + 1} className="erp-ranking-list">
          {rows.map((item, index) => {
            const share = shares.shares[start + index],
              position =
                item.value === null
                  ? null
                  : isShare
                    ? (share ?? 0)
                    : (100 * (item.value - domain.low)) / range;
            return (
              <li
                key={`${start + index}-${item.label}`}
                tabIndex={0}
                title={`${item.label}: ${format(item.value)}`}
              >
                <div className="erp-ranking-label">
                  <span className="erp-ranking-number">
                    {String(start + index + 1).padStart(2, "0")}
                  </span>
                  {item.href ? (
                    <Link href={item.href}>{item.label}</Link>
                  ) : (
                    <span>{item.label}</span>
                  )}
                  <strong>
                    {isShare && share !== null
                      ? `${share.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`
                      : format(item.value)}
                  </strong>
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
                              chartPalette[
                                (start + index) % chartPalette.length
                              ],
                      }}
                    />
                  )}
                </div>
                <small>
                  {item.detail ||
                    (item.value === null
                      ? "Sem dados"
                      : isShare
                        ? format(item.value)
                        : !participation || share === null
                          ? "Valor informado"
                          : `${share.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% dos grupos retornados`)}
                </small>
              </li>
            );
          })}
        </ol>
      )}
      {items.length > 8 && (
        <TablePagination
          label="Páginas dos grupos do gráfico"
          page={page}
          pages={pages}
          range={`${start + 1}–${Math.min(start + 8, items.length)} de ${items.length} grupos`}
          onPageChange={setPage}
        />
      )}
      <p className="infographic-note">
        {participation
          ? "Escala compartilhada entre páginas. Percentuais usam todos os grupos retornados; valores ausentes permanecem sem dados."
          : "Escala compartilhada entre páginas. Valores ausentes permanecem sem dados; esta métrica não representa uma participação."}
      </p>
    </div>
  );
}
