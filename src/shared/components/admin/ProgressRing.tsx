"use client";
export default function ProgressRing({
  value,
  color,
  label,
}: {
  value: number | null;
  color: string;
  label: string;
}) {
  const valid =
    value !== null && Number.isFinite(value) && value >= 0 && value <= 100;
  return (
    <div
      className="erp-progress-ring"
      role="img"
      aria-label={`${label}: ${valid ? `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` : "sem proporção disponível"}`}
    >
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r="48"
          fill="none"
          stroke="#edf1f7"
          strokeWidth="9"
        />
        {valid && value > 0 && (
          <circle
            cx="60"
            cy="60"
            r="48"
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray={`${value} ${100 - value}`}
            transform="rotate(-90 60 60)"
          />
        )}
      </svg>
      <strong>
        {valid
          ? `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`
          : "—"}
      </strong>
    </div>
  );
}
