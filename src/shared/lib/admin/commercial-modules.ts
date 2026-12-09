import { salesPageLink } from "./sales-links.ts";

/** Group routines without retiring their permanent IDs or breaking saved URLs. */
export const commercialModules = [
  {
    id: "summary",
    label: "Visão geral",
    icon: "dashboard",
    paths: ["/gestor/vendas/resumo/"],
  },
  {
    id: "orders",
    label: "Pedidos",
    icon: "cart",
    paths: ["/gestor/vendas/", "/gestor/vendas/atendimento/"],
  },
  {
    id: "finance",
    label: "Financeiro",
    icon: "wallet",
    paths: [
      "/gestor/vendas/recebimentos/",
      "/gestor/vendas/reembolsos/",
      "/gestor/vendas/movimentacoes/",
    ],
  },
  {
    id: "customers",
    label: "Clientes",
    icon: "users",
    paths: ["/gestor/clientes/"],
  },
  { id: "delivery", label: "Entregas", icon: "map", paths: ["/gestor/mapa/"] },
] as const;
export function commercialModule(pathname: string) {
  const path = pathname.replace(/\/+$/, "") + "/";
  return commercialModules.find((module) =>
    module.paths.some((value) => value === path),
  );
}
export function commercialModuleLink(path: string, source: URLSearchParams) {
  const finance = commercialModule(path)?.id === "finance";
  // Each finance view owns its financial status; it must never leak into its sibling.
  return salesPageLink(
    path,
    source,
    path === "/gestor/vendas/movimentacoes/"
      ? { status: "", fulfillment: "", metric: "", category: "", delivery: "" }
      : finance
        ? { status: "", fulfillment: "", metric: "" }
        : {},
  );
}
