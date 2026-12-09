"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { financialComposition } from "../../lib/admin/financial-composition";
import DistributionChart from "./DistributionChart";
import { chartColors } from "../../lib/admin/chart-style";
export default function BentoComposition({
  received,
  refunded,
  net,
  currency,
  href,
  children,
}: {
  received: string;
  refunded: string;
  net: string;
  currency: string;
  href: string;
  children?: ReactNode;
}) {
  const parts = financialComposition(received, refunded);
  const valid =
    parts.state === "balanced" &&
    net.trim() !== "" &&
    Number.isFinite(Number(net)) &&
    Math.abs(Number(net) - parts.net) < 0.005;
  const money = (value: number | null) =>
    value === null
      ? "—"
      : new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(
          value,
        );
  return (
    <section
      className="bento-tile bento-composition"
      aria-label="Composição financeira do recebido"
    >
      <header>
        <h2>Composição do recebido</h2>
        <Link href={href} aria-label="Abrir composição no financeiro">
          <ArrowUpRight size={17} />
        </Link>
      </header>
      <DistributionChart
        label="Divisão entre líquido e reembolsado"
        total={Number.isFinite(parts.received) ? parts.received : undefined}
        totalLabel="Recebido"
        proportions={valid}
        format={money}
        items={[
          {
            label: "Líquido",
            value:
              net.trim() && Number.isFinite(Number(net)) ? Number(net) : null,
            color: chartColors.teal,
          },
          {
            label: "Reembolsado",
            value: Number.isFinite(parts.refunded) ? parts.refunded : null,
            color: chartColors.coral,
          },
        ]}
      />
      <p className="erp-chart-note">
        O líquido considera reembolsos e não deduz custos.
      </p>
      {children}
    </section>
  );
}
