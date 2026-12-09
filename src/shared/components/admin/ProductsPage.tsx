import {
  ADMIN_PRODUCT_PAGE_SIZE,
  adminContext,
  adminProducts,
  adminQuerySchema,
} from "../../server/admin/repository";
import { DataNotice, PageHeading, number } from "./Primitives";
import AutoFilterForm from "./AutoFilterForm";
import TablePagination from "./TablePagination";
import QuickFilters from "./QuickFilters";
import ProductList, { ProductFilters } from "./ProductList";
import "./product-order.css";
export default async function ProductsPage({
  searchParams,
  mode = "products",
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  mode?: "products" | "stock" | "offers";
}) {
  const raw = await searchParams;
  const parsed = adminQuerySchema.safeParse({
    ...raw,
    ...(mode === "offers" ? { offers: "1" } : {}),
  });
  const query = parsed.success
    ? parsed.data
    : adminQuerySchema.parse({ offers: mode === "offers" ? "1" : "0" });
  const view = mode === "stock" ? "stock" : "basic";
  const [context, result] = await Promise.all([
    adminContext(view),
    adminProducts(query, { view }),
  ]);
  const base =
    mode === "stock"
      ? "/gestor/estoque/"
      : mode === "offers"
        ? "/gestor/ofertas/"
        : "/gestor/produtos/";
  const pageHref = (page: number) => {
    const { page: _currentPage, ...filters } = query;
    return `${base}?${new URLSearchParams({ ...filters, page: String(page) })}`;
  };
  const offset = (result.page - 1) * ADMIN_PRODUCT_PAGE_SIZE;
  return (
    <AutoFilterForm action={base} className="admin-products-form">
      <PageHeading
        title={
          mode === "stock"
            ? "Estoque"
            : mode === "offers"
              ? "Ofertas"
              : "Produtos"
        }
        description={
          mode === "stock"
            ? "Quantidades agregadas da última importação. Não representam uma reserva ou disponibilidade por loja."
            : mode === "offers"
              ? "Variantes com preço menor que o preço anterior cadastrado. Vigência e regras finais são confirmadas na loja."
              : "Encontre produtos por nome, SKU ou marca e consulte os detalhes da sua seleção."
        }
      />
      <ProductFilters
        query={query}
        canExport={result.products.length > 0}
        sortable={mode === "offers"}
      />
      <DataNotice context={context} />
      <section className="admin-panel admin-product-panel">
        <QuickFilters
          label="Filtrar produtos por estoque"
          items={[
            ["all", "Todos", "info"],
            ["above", "Acima do mínimo", "success"],
            ["low", "Estoque baixo", "warning"],
            ["out", "Sem estoque", "danger"],
            ["unknown", "Não informado", "neutral"],
          ].map(([key, label, tone]) => ({
            key,
            label,
            tone: tone as "info" | "success" | "warning" | "danger" | "neutral",
            count: result.facets[key],
            active: query.stock === key,
            href: `${base}?${new URLSearchParams({ ...query, page: "1", offers: query.offers, stock: key } as unknown as Record<string, string>)}`,
          }))}
        />

        {mode === "offers" && (
          <div className="admin-products-orderbar">
            <span>{number(result.total)} ofertas encontradas</span>
          </div>
        )}
        <ProductList
          showUpdatedAt={mode === "offers"}
          resetKey={pageHref(result.page)}
          search={query.q}
          products={result.products}
          settings={context.settings}
        />
        {result.total > 0 && (
          <TablePagination
            label="Páginas de produtos"
            page={result.page}
            pages={result.pages}
            range={`${number(offset + 1)}–${number(offset + result.products.length)} de ${number(result.total)} produtos`}
            hrefs={{
              previous: result.page > 1 ? pageHref(result.page - 1) : undefined,
              next:
                result.page < result.pages
                  ? pageHref(result.page + 1)
                  : undefined,
            }}
          />
        )}
      </section>
    </AutoFilterForm>
  );
}
