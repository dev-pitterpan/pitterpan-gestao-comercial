"use client";
import { useMemo } from "react";
import { chartDate } from "../../lib/admin/infographic";
import FinancialTrend from "./FinancialTrend";
export type TimelinePoint = { day: string; value: number | null };
/** One temporal renderer for finance, sales and analytics, with source values intact. */
export default function InfographicTimeline({
  rows,
  format,
  label,
  previous,
  coral = false,
}: {
  rows: TimelinePoint[];
  format: (value: number | null) => string;
  label: string;
  previous?: (number | null)[];
  coral?: boolean;
}) {
  const points = useMemo(
    () => rows.map((row) => ({ label: chartDate(row.day), value: row.value })),
    [rows],
  );
  const comparison = useMemo(
    () =>
      previous?.slice(0, rows.length).map((value, i) => ({
        label: `Posição ${i + 1} da comparação`,
        value,
      })),
    [previous, rows.length],
  );
  return (
    <div className="erp-timeline">
      <FinancialTrend
        points={points}
        previous={comparison}
        formatValue={format}
        metricLabel={label}
        period="day"
        coral={coral}
      />
    </div>
  );
}
