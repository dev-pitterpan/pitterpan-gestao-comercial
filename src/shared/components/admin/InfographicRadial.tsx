"use client";
import DistributionChart from "./DistributionChart";
import type { CircularItem } from "../../lib/admin/circular-chart";
export type RadialItem = CircularItem;
/** All proportional charts share the same light donut/pizza renderer. */
export default function InfographicRadial({
  items,
  total,
  label,
  format,
  onSelect,
  selected,
  proportions = true,
}: {
  items: RadialItem[];
  total?: number;
  label: string;
  format: (value: number | null) => string;
  onSelect?: (index: number | null) => void;
  selected?: number | null;
  proportions?: boolean;
  variant?: "rings" | "fan" | "segments";
  extent?: number;
}) {
  return (
    <DistributionChart
      items={items}
      total={total}
      label={label}
      format={format}
      selected={selected}
      onSelect={onSelect}
      proportions={proportions}
      maxSlices={items.length + 1}
    />
  );
}
