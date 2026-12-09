import { requireSession } from "@shared/server/auth/session";
import { database } from "@shared/server/database/client";
import { readWinthorStock } from "@shared/server/winthor/repository";
import { stockQuantity as number } from "@shared/server/winthor/contract";
import {
  PageHeading,
  Pagination,
  dateTime,
} from "@shared/components/admin/Primitives";
import WinthorConnector from "@shared/components/admin/WinthorConnector";
import styles from "@shared/components/admin/DataWorkspace.module.css";
const path = "/gestor/winthor/estoque-por-loja/";
const health: Record<string, string> = {
  waiting: "Aguardando a primeira conexão",
  online: "Último contato recebido",
  oracle_unavailable: "Confira o acesso ao Oracle no computador",
  schema_unavailable:
    "Confira o proprietário das tabelas e as permissões Oracle",
  sync_failed: "Confira a janela do conector no computador",
};
export default async function WinthorStockPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireSession(["admin", "gestor"]),
    params = await searchParams;
  const value = (key: string) =>
    typeof params[key] === "string" ? params[key].slice(0, 120) : "";
  const data = process.env.DATABASE_URL
    ? await readWinthorStock(
        database(),
        value("q"),
        value("branch"),
        Number(value("page")),
      ).catch(() => null)
    : null;
  const snapshot = data?.snapshot,
    connector = data?.connector;
  const stale =
    !!snapshot &&
    Date.now() - new Date(snapshot.completed_at).getTime() > 30 * 60 * 1000;
  return (
    <>
      <PageHeading
        eyebrow="WINTHOR · CONSULTA DAS LOJAS"
        title="Estoque por loja"
        description="Consulte a última leitura completa do Oracle, com a identificação de cada filial e da origem dos saldos."
      />
      <div className={styles.workspace}>
        {session.role === "admin" && (
          <WinthorConnector active={!!connector?.active} />
        )}
        {!data ? (
          <div className={`${styles.notice} ${styles.warning}`}>
            A estrutura de integração ainda não está disponível. Confira a
            configuração do banco e a migração do sistema antes de instalar o
            conector.
          </div>
        ) : (
          <>
            <section className={styles.notice}>
              <strong>
                {connector
                  ? `${connector.name} · ${connector.active ? health[connector.health] || "Confira o conector" : "Conector revogado"}`
                  : "Nenhum computador conectado"}
              </strong>
              <br />
              {connector?.last_seen_at
                ? `Último contato: ${dateTime(connector.last_seen_at)}.`
                : "A primeira conexão será registrada depois da configuração no computador."}{" "}
              As leituras dependem de o computador estar ligado, com a janela do
              conector aberta e acesso à rede da empresa.
            </section>
            {!snapshot ? (
              <section className={styles.panel}>
                <h2>Aguardando a primeira leitura do WinThor</h2>
                <p className={styles.muted}>
                  Nenhum saldo foi importado ainda. Configure o conector e
                  confira as filiais para preencher esta rotina com dados reais
                  do Oracle.
                </p>
              </section>
            ) : (
              <>
                <div
                  className={`${styles.notice} ${stale ? styles.warning : ""}`}
                >
                  <strong>
                    {stale
                      ? "Leitura desatualizada. Confira o conector antes de usar os saldos."
                      : "Última leitura completa do Oracle"}
                  </strong>
                  <br />
                  Origem observada em {dateTime(String(snapshot.observed_at))}.
                  Publicação em {dateTime(snapshot.completed_at)}.{" "}
                  {snapshot.received_rows} posições nas filiais selecionadas.
                  Saldo gerencial: PCEST.QTESTGER; reservado: QTRESERV quando
                  disponível. Estoque disponível para venda depende de outras
                  regras do WinThor e não é calculado nesta tela. O código de
                  barras não confirma o vínculo com o SKU da Shopify.
                </div>
                {snapshot.missing_descriptions > 0 && (
                  <div className={`${styles.notice} ${styles.warning}`}>
                    <strong>Descrições não informadas na origem</strong>
                    <br />
                    {snapshot.missing_descriptions} posições sem descrição no
                    Oracle. Os saldos foram mantidos e os produtos estão
                    identificados pelo código WinThor.
                  </div>
                )}
                {snapshot.missing_balances > 0 && (
                  <div className={`${styles.notice} ${styles.warning}`}>
                    <strong>Saldos não informados na origem</strong>
                    <br />
                    {snapshot.missing_balances} posições com saldo gerencial
                    nulo no Oracle. Esses registros mostram “Não informado” e
                    não representam estoque zero.
                  </div>
                )}
                <section className={styles.panel}>
                  <div className={styles.intro}>
                    <div>
                      <h2>Posições de estoque</h2>
                      <p>
                        A leitura considera exclusivamente as filiais
                        selecionadas no computador.
                      </p>
                    </div>
                    <form action={path} className={styles.filters}>
                      <label>
                        Produto, código ou EAN
                        <input
                          name="q"
                          defaultValue={value("q")}
                          maxLength={120}
                        />
                      </label>
                      <label>
                        Filial
                        <select name="branch" defaultValue={value("branch")}>
                          <option value="">Todas as filiais importadas</option>
                          {snapshot.branches.map((branch) => (
                            <option key={branch.code} value={branch.code}>
                              {branch.code} · {branch.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button className="admin-button">Consultar</button>
                    </form>
                  </div>
                  {data.rows.length ? (
                    <div className={styles.scroll}>
                      <table className={`${styles.table} ${styles.cardsTable}`}>
                        <thead>
                          <tr>
                            <th>Produto</th>
                            <th>Filial</th>
                            <th>Saldo gerencial</th>
                            <th>Reservado</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.rows.map((row) => (
                            <tr key={`${row.branch_code}:${row.product_code}`}>
                              <td className={styles.stockDescription}>
                                {row.name.length > 240 ? (
                                  <>
                                    {Array.from(row.name)
                                      .slice(0, 180)
                                      .join("")}
                                    …
                                    <details>
                                      <summary>Ver descrição completa</summary>
                                      {row.name}
                                    </details>
                                  </>
                                ) : (
                                  row.name || `Produto ${row.product_code}`
                                )}
                                {!row.name && (
                                  <small>
                                    Descrição não informada na origem
                                  </small>
                                )}
                                <small>
                                  Código WinThor {row.product_code}
                                  {row.barcode ? ` · EAN ${row.barcode}` : ""}
                                  {row.unit ? ` · ${row.unit}` : ""}
                                </small>
                              </td>
                              <td data-label="Filial">
                                {row.branch_code} ·{" "}
                                {snapshot.branches.find(
                                  (b) => b.code === row.branch_code,
                                )?.name || "Filial importada"}
                              </td>
                              <td
                                data-label="Saldo gerencial"
                                className={styles.stockQuantity}
                              >
                                {number(row.balance)}
                              </td>
                              <td
                                data-label="Reservado"
                                className={styles.stockQuantity}
                              >
                                {number(row.reserved)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className={styles.empty}>
                      Nenhuma posição encontrada para os critérios informados.
                    </p>
                  )}
                  <Pagination
                    page={data.page}
                    pages={data.pages}
                    total={data.total}
                    base={path}
                    params={{ q: value("q"), branch: value("branch") }}
                  />
                </section>
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}
