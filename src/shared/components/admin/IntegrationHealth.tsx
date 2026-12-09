import Link from "next/link";
import { database } from "../../server/database/client";
import { salesReady, salesConfig } from "../../server/sales/config";
import { readSalesHealth } from "../../server/sales/health";
import { dateTime } from "./Primitives";
import styles from "./DataWorkspace.module.css";
export default async function IntegrationHealth() {
  const data = salesReady()
    ? await readSalesHealth(
        database(),
        salesConfig().SHOPIFY_SALES_STORE_DOMAIN,
      ).catch(() => null)
    : null;
  return (
    <section className={styles.panel}>
      <div className={styles.intro}>
        <div>
          <h2>Saúde da operação Shopify</h2>
          <p>
            Recebimento do evento, aplicação nos pedidos e reconciliação são
            etapas diferentes.
          </p>
        </div>
        <Link href="/gestor/vendas/movimentacoes/" className="admin-button">
          Ver movimentações
        </Link>
      </div>
      {!data ? (
        <p className={styles.empty}>
          A saúde da integração de vendas não pôde ser consultada. Confira a
          configuração e a disponibilidade do banco.
        </p>
      ) : (
        <>
          <div className="erp-value-strip">
            <div className="erp-value-readout">
              <small>Eventos aguardando aplicação</small>
              <strong>{data.queue.pending}</strong>
              <small>Mais antigo: {dateTime(data.queue.oldest)}</small>
            </div>
            <div
              className={`erp-value-readout ${Number(data.queue.failed) ? "is-danger" : ""}`}
            >
              <small>Eventos que precisam de revisão</small>
              <strong>{data.queue.failed}</strong>
              <small>Consulte e reprocese as exceções nesta página.</small>
            </div>
            <div className="erp-value-readout">
              <small>Pedidos com transações a conferir</small>
              <strong>{data.transactions.pending}</strong>
              <small>
                {data.transactions.failed} atingiram o limite de tentativas.
              </small>
            </div>
          </div>
          <div className={styles.scroll}>
            <table className={styles.table}>
              <tbody>
                <tr>
                  <th>Último evento recebido</th>
                  <td>{dateTime(data.state?.last_webhook_at || null)}</td>
                </tr>
                <tr>
                  <th>Último evento aplicado</th>
                  <td>{dateTime(data.state?.last_event_applied_at || null)}</td>
                </tr>
                <tr>
                  <th>Última reconciliação completa</th>
                  <td>{dateTime(data.state?.completed_at || null)}</td>
                </tr>
                <tr>
                  <th>Início da cobertura registrada</th>
                  <td>{dateTime(data.state?.coverage_from || null)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className={styles.muted}>
            Este painel descreve os dados locais da integração. Não confirma
            recebimento no banco, entrega ao cliente ou restauração de backup.
          </p>
        </>
      )}
    </section>
  );
}
