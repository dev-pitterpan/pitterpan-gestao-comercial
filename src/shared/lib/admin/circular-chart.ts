import { chartNumber, distribution } from "./infographic.ts";
import { chartPalette } from "./chart-style.ts";

export type CircularItem = {
  label: string;
  value: number | null;
  color?: string;
  detail?: string;
  href?: string;
};
export type CircularSlice = CircularItem & {
  key: string;
  value: number;
  color: string;
  indices: number[];
};

/** Group small slices without changing the denominator or dropping source rows. */
export function circularChartData(
  items: CircularItem[],
  base?: number,
  limit = 6,
) {
  const values = items.map((item) => chartNumber(item.value));
  const result = distribution(values, base);
  const complete = values.every((value) => value !== null && value >= 0);
  const proposed = base === undefined ? (complete ? result.total : null) : base;
  const total =
    proposed !== null && Number.isFinite(proposed) ? proposed : null;
  const sum = values.reduce<number>((acc, value) => acc + (value ?? 0), 0);
  const tolerance =
    Number.EPSILON *
    Math.max(Math.abs(result.total), Math.abs(sum), Number.MIN_VALUE) *
    16;
  if (!result.valid || sum > result.total + tolerance)
    return {
      state:
        complete && total === 0 && sum === 0
          ? ("zero" as const)
          : ("unavailable" as const),
      total,
      slices: [] as CircularSlice[],
      grouped: 0,
    };
  const source: CircularSlice[] = items.map((item, index) => ({
    ...item,
    key: `source-${index}`,
    value: values[index]!,
    color: item.color || chartPalette[index % chartPalette.length],
    indices: [index],
  }));
  const missing = result.total - sum;
  if (missing > tolerance)
    source.push({
      key: "undetailed",
      label: "Não detalhado",
      value: missing,
      color: "#a3afc1",
      indices: [],
      detail: "Parcela da base não detalhada nos grupos recebidos",
    });
  const count = Math.max(2, Number.isFinite(limit) ? Math.floor(limit) : 6);
  if (source.length <= count)
    return {
      state: "ready" as const,
      total: result.total,
      slices: source,
      grouped: 0,
    };
  const sorted = [...source].sort((a, b) => b.value - a.value);
  const rest = sorted.slice(count - 1);
  return {
    state: "ready" as const,
    total: result.total,
    grouped: rest.length,
    slices: [
      ...sorted.slice(0, count - 1),
      {
        key: "other",
        label: "Outros grupos",
        value: rest.reduce((sum, item) => sum + item.value, 0),
        color: "#a3afc1",
        indices: rest.flatMap((item) => item.indices),
        detail: `${rest.length} grupos reunidos; valores individuais disponíveis abaixo`,
      },
    ],
  };
}

/** Nested funnel stages are independent progress measures, never pizza slices. */
export function sessionProgress(values: (number | null)[]) {
  const base = values[0];
  let last = Infinity;
  const consistent = values.every((value) => {
    if (value === null) return true;
    if (!Number.isFinite(value) || value < 0 || value > last) return false;
    last = value;
    return true;
  });
  return values.map((value) =>
    consistent &&
    base !== null &&
    base > 0 &&
    value !== null &&
    value >= 0 &&
    value <= base
      ? (100 * value) / base
      : null,
  );
}
