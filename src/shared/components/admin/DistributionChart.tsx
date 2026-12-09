"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChartPie, CircleDashed, ArrowUpRight } from "lucide-react";
import { PieChart } from "echarts/charts";
import { TooltipComponent } from "echarts/components";
import { init, use, type EChartsType } from "echarts/core";
import { SVGRenderer } from "echarts/renderers";
import {
  circularChartData,
  type CircularItem,
} from "../../lib/admin/circular-chart";

use([PieChart, TooltipComponent, SVGRenderer]);
const percent = (value: number) =>
  `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
export default function DistributionChart({
  items,
  label,
  format,
  total,
  totalLabel = "Total informado",
  selected,
  onSelect,
  proportions = true,
  mode: controlledMode,
  controls = true,
  maxSlices = 6,
}: {
  items: CircularItem[];
  label: string;
  format: (value: number | null) => string;
  total?: number;
  totalLabel?: string;
  selected?: number | null;
  onSelect?: (index: number | null) => void;
  proportions?: boolean;
  mode?: "donut" | "pie";
  controls?: boolean;
  maxSlices?: number;
}) {
  const [view, setView] = useState<"donut" | "pie">("donut");
  const [pinned, setPinned] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const mode = controlledMode || view;
  const model = useMemo(
    () => circularChartData(items, total, maxSlices),
    [items, total, maxSlices],
  );
  const valid = proportions && model.state === "ready";
  const mapped =
    selected == null
      ? pinned
      : model.slices.findIndex((slice) => slice.indices.includes(selected));
  const index =
    hovered ??
    (mapped !== null && mapped >= 0 && mapped < model.slices.length
      ? mapped
      : null);
  const current = index === null ? null : model.slices[index];
  const amount = current ? format(current.value) : format(model.total);
  const chosen =
    valid && current && model.total
      ? percent((100 * current.value) / model.total)
      : null;
  const node = useRef<HTMLDivElement>(null),
    chart = useRef<EChartsType | null>(null);
  const pick = (position: number | null) => {
    const next = position === pinned ? null : position;
    setPinned(next);
    const slice = next === null ? null : model.slices[next];
    onSelect?.(slice?.indices.length === 1 ? slice.indices[0] : null);
  };
  const picker = useRef(pick);
  picker.current = pick;
  useEffect(() => {
    if (!node.current) return;
    const instance = init(node.current, undefined, { renderer: "svg" });
    chart.current = instance;
    const observer = new ResizeObserver(() => instance.resize());
    observer.observe(node.current);
    instance.on("click", (event) =>
      picker.current(
        typeof event.dataIndex === "number" ? event.dataIndex : null,
      ),
    );
    instance.on("mouseover", (event) =>
      setHovered(typeof event.dataIndex === "number" ? event.dataIndex : null),
    );
    instance.on("globalout", () => setHovered(null));
    return () => {
      observer.disconnect();
      instance.dispose();
      chart.current = null;
    };
  }, []);
  useEffect(() => {
    chart.current?.setOption(
      {
        animation: false,
        tooltip: {
          trigger: "item",
          renderMode: "richText",
          confine: true,
          backgroundColor: "#fff",
          borderColor: "#e1e8f2",
          borderWidth: 1,
          padding: [10, 13],
          textStyle: { color: "#28374d", fontSize: 12 },
          formatter: (event: { dataIndex: number }) => {
            const slice = model.slices[event.dataIndex];
            return slice && model.total
              ? `${slice.label}\n${format(slice.value)} · ${percent((100 * slice.value) / model.total)}`
              : "Distribuição indisponível";
          },
        },
        series: [
          {
            type: "pie",
            radius: mode === "donut" ? ["65%", "88%"] : [0, "87%"],
            center: ["50%", "50%"],
            startAngle: 90,
            padAngle:
              model.slices.filter((slice) => slice.value > 0).length > 1
                ? 3
                : 0,
            stillShowZeroSum: false,
            showEmptyCircle: true,
            emptyCircleStyle: { color: "#edf1f7", borderWidth: 0 },
            label: { show: false },
            labelLine: { show: false },
            itemStyle: {
              borderRadius: mode === "donut" ? 8 : 6,
              borderColor: "#fff",
              borderWidth: 2,
            },
            emphasis: {
              scale: true,
              scaleSize: 5,
              itemStyle: { shadowBlur: 12, shadowColor: "#344b741c" },
            },
            data: valid
              ? model.slices.map((slice) => ({
                  name: slice.label,
                  value: slice.value,
                  itemStyle: { color: slice.color },
                }))
              : [],
          },
        ],
      },
      { notMerge: true },
    );
  }, [model, valid, mode, format]);
  useEffect(() => {
    chart.current?.dispatchAction({ type: "downplay", seriesIndex: 0 });
    if (index !== null && valid)
      chart.current?.dispatchAction({
        type: "highlight",
        seriesIndex: 0,
        dataIndex: index,
      });
  }, [index, valid, model, mode]);
  return (
    <div className="erp-distribution" role="group" aria-label={label}>
      {controls && (
        <div className="erp-distribution-toolbar">
          <span>Distribuição</span>
          <div
            className="erp-chart-switch"
            role="group"
            aria-label="Formato da distribuição"
          >
            <button
              type="button"
              aria-pressed={mode === "donut"}
              onClick={() => setView("donut")}
            >
              <CircleDashed size={13} />
              Rosca
            </button>
            <button
              type="button"
              aria-pressed={mode === "pie"}
              onClick={() => setView("pie")}
            >
              <ChartPie size={13} />
              Pizza
            </button>
          </div>
        </div>
      )}
      <div className="erp-distribution-layout">
        <div
          className="erp-distribution-figure"
          role="group"
          tabIndex={0}
          aria-label={`${label} em ${mode === "donut" ? "rosca" : "pizza"}. Use as setas para explorar as categorias.`}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setPinned(null);
              setHovered(null);
              onSelect?.(null);
              return;
            }
            if (
              !["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key) ||
              !model.slices.length
            )
              return;
            event.preventDefault();
            const next =
              event.key === "Home"
                ? 0
                : event.key === "End"
                  ? model.slices.length - 1
                  : Math.max(
                      0,
                      Math.min(
                        model.slices.length - 1,
                        (index ??
                          (event.key === "ArrowRight"
                            ? -1
                            : model.slices.length)) +
                          (event.key === "ArrowRight" ? 1 : -1),
                      ),
                    );
            setPinned(next);
            setHovered(next);
            const slice = model.slices[next];
            onSelect?.(slice.indices.length === 1 ? slice.indices[0] : null);
          }}
        >
          <div
            ref={node}
            className="erp-distribution-plot"
            aria-hidden="true"
          />
          {mode === "donut" && (
            <div className="erp-distribution-center" aria-live="polite">
              <small>{current?.label || totalLabel}</small>
              <strong
                className={amount.length > 14 && !chosen ? "is-long" : ""}
              >
                {chosen || amount}
              </strong>
              <span>
                {current
                  ? amount
                  : valid
                    ? "Base da distribuição"
                    : model.state === "zero"
                      ? "Sem valores positivos"
                      : "Dados insuficientes"}
              </span>
            </div>
          )}
          {mode === "pie" && (
            <div className="erp-distribution-caption" aria-live="polite">
              <span>{current?.label || totalLabel}</span>
              <strong>{amount}</strong>
              {chosen && <small>{chosen}</small>}
            </div>
          )}
        </div>
        <div className="erp-distribution-legend">
          {(valid
            ? model.slices
            : items.map((item, i) => ({
                ...item,
                key: `raw-${i}`,
                indices: [i],
                color: item.color || "#94a3b8",
              }))
          ).map((slice, i) => (
            <button
              key={slice.key}
              type="button"
              aria-pressed={index === i}
              onMouseEnter={() => valid && setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => valid && setHovered(i)}
              onBlur={() => setHovered(null)}
              onClick={() => (valid ? pick(i) : onSelect?.(i))}
            >
              <i style={{ background: slice.color }} />
              <span>
                {slice.label}
                {slice.detail && <small>{slice.detail}</small>}
              </span>
              <strong>
                {format(slice.value)}
                <small>
                  {valid && model.total && slice.value !== null
                    ? percent((100 * slice.value) / model.total)
                    : "—"}
                </small>
              </strong>
            </button>
          ))}
        </div>
      </div>
      {current?.href && (
        <Link className="erp-distribution-link" href={current.href}>
          Consultar {current.label.toLocaleLowerCase("pt-BR")}{" "}
          <ArrowUpRight size={13} />
        </Link>
      )}
      {model.grouped > 0 && (
        <p className="erp-chart-note">
          Os menores grupos foram reunidos em “Outros grupos”. A base inclui
          todos os valores retornados.
        </p>
      )}
      {!valid && (
        <p className="erp-chart-note">
          {model.state === "zero"
            ? "A base informada é zero. Os valores permanecem na legenda."
            : "Proporções indisponíveis para base incompleta, negativa ou incompatível. Os valores de origem foram preservados."}
        </p>
      )}
    </div>
  );
}
