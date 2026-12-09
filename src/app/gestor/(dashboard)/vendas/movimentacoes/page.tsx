import { requireSession } from "@shared/server/auth/session";
import { database } from "@shared/server/database/client";
import { salesConfig, salesReady } from "@shared/server/sales/config";
import { readCashMovements } from "@shared/server/sales/transactions";
import {
  dateRangeSchema,
  shiftDate,
  todayDate,
} from "@shared/lib/admin/date-range";
import {
  PageHeading,
  dateTime,
  Pagination,
} from "@shared/components/admin/Primitives";
import MovementFilters from "@shared/components/admin/MovementFilters";
import AdministrationLink from "@shared/components/admin/AdministrationLink";
import styles from "@shared/components/admin/DataWorkspace.module.css";

const path = "/gestor/vendas/movimentacoes/";
const price = (amount: string, currency: string) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(
    Number(amount),
  );
export default async function MovementsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession(["admin", "gestor"]);
  const params = await searchParams;
  const value = (key: string) =>
    typeof params[key] === "string" ? params[key] : "";
  const parsed = dateRangeSchema.safeParse({
    start: value("start"),
    end: value("end"),
  });
  const range =
    parsed.success && parsed.data.start
      ? parsed.data
      : { start: shiftDate(todayDate(), -29), end: todayDate() };
  const kind = ["in", "out"].includes(value("kind")) ? value("kind") : "all";
  const data = salesReady()
    ? await readCashMovements(
        database(),
        salesConfig().SHOPIFY_SALES_STORE_DOMAIN,
        range.start,
        range.end,
        Number(value("page")),
        kind,
      ).catch(() => null)
    : null;
  return (
    <>
      <PageHeading
        eyebrow="Financeiro · Shopify"
        title="Movimentações"
        description="Recebimentos e reembolsos pela data informada em cada transação."
        filters={<MovementFilters {...range} kind={kind} />}
      />
      <div className={styles.workspace}>
        <div className={styles.notice}>
          Esta visão considera transações Shopify concluídas, na data do
          processamento. Autorizações, tentativas e pedidos de teste não entram
          nos totais. Os valores não incluem custos, taxas ou conciliação
          bancária e não representam lucro.
        </div>
        {!data ? (
          <section className={styles.panel}>
            <p role="alert">
              Não foi possível consultar as movimentações. Confira a integração
              e a migração de vendas em Sincronizações.
            </p>
          </section>
        ) : (
          <>
            <div
              className={`${styles.notice} ${Number(data.coverage.unverified) || Number(data.coverage.undated) || Number(data.coverage.mismatches) ? styles.warning : ""}`}
              role="status"
            >
              <strong>
                Cobertura das transações: {data.coverage.checked} de{" "}
                {data.coverage.orders} pedidos importados conferidos.
              </strong>{" "}
              {Number(data.coverage.unverified) > 0 &&
                `${data.coverage.unverified} pedidos aguardam conferência ou nova leitura; os totais podem estar incompletos. `}
              {Number(data.coverage.undated) > 0 &&
                `${data.coverage.undated} transações sem data de processamento não foram somadas. `}
              {Number(data.coverage.mismatches) > 0 &&
                `${data.coverage.mismatches} pedidos têm diferenças entre seus valores acumulados e as transações importadas; confira a origem antes do fechamento. `}
              Última conferência: {dateTime(data.coverage.last_checked)}. O
              processamento continua na sincronização de pedidos.
              {Number(data.coverage.unverified) > 0 && (
                <AdministrationLink>Administrar conferência</AdministrationLink>
              )}
            </div>
            {data.totals.map((row) => (
              <section className={styles.panel} key={row.currency}>
                <div className={styles.intro}>
                  <h2>Movimentações em {row.currency}</h2>
                  <p>{row.movements} transações no período selecionado</p>
                </div>
                <div className="erp-value-strip">
                  <div className="erp-value-readout">
                    <small>Recebimentos processados</small>
                    <strong>{price(row.received, row.currency)}</strong>
                  </div>
                  <div className="erp-value-readout is-danger">
                    <small>Reembolsos processados</small>
                    <strong>{price(row.refunded, row.currency)}</strong>
                  </div>
                  <div className="erp-value-readout">
                    <small>Saldo das movimentações</small>
                    <strong>{price(row.net, row.currency)}</strong>
                  </div>
                </div>
              </section>
            ))}
            <section className={styles.panel}>
              <div className={styles.intro}>
                <div>
                  <h2>Histórico de movimentações</h2>
                  <p>
                    Data de processamento em Brasília. Abra o pedido para
                    consultar a origem.
                  </p>
                </div>
                {data.rows.length > 0 && (
                  <a
                    className="admin-button"
                    href={`/api/admin/sales/transactions/?${new URLSearchParams({ ...range, kind, page: String(data.page) })}`}
                  >
                    Exportar esta página
                  </a>
                )}
              </div>
              {data.rows.length ? (
                <div className={styles.scroll}>
                  <table className={`${styles.table} ${styles.cardsTable}`}>
                    <thead>
                      <tr>
                        <th>Processamento</th>
                        <th>Pedido</th>
                        <th>Movimentação</th>
                        <th>Meio de pagamento</th>
                        <th className={styles.amount}>Valor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.map((row) => (
                        <tr key={row.id}>
                          <td data-label="Processamento">
                            {dateTime(row.processed_at)}
                          </td>
                          <td>
                            <a
                              target="_blank"
                              rel="noopener noreferrer"
                              href={`https://${salesConfig().SHOPIFY_SALES_STORE_DOMAIN}/admin/orders/${row.order_id.split("/").at(-1)}`}
                            >
                              {row.name} ↗
                            </a>
                            <small>Transação {row.id.split("/").at(-1)}</small>
                          </td>
                          <td>
                            <span
                              className={`${styles.tag} ${row.kind === "REFUND" ? styles.out : ""}`}
                            >
                              {row.kind === "REFUND"
                                ? "Reembolso"
                                : "Recebimento"}
                            </span>
                          </td>
                          <td>{row.gateway || "Não informado"}</td>
                          <td data-label="Valor" className={styles.amount}>
                            {row.kind === "REFUND" ? "− " : ""}
                            {price(row.amount, row.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className={styles.empty}>
                  Nenhuma movimentação processada encontrada neste período.
                  Confira a cobertura acima antes de concluir que não houve
                  recebimentos.
                </p>
              )}
              <Pagination
                page={data.page}
                pages={data.pages}
                total={data.total}
                base={path}
                params={{ ...range, kind }}
              />
            </section>
          </>
        )}
      </div>
    </>
  );
}
