import Link from "next/link";
import {
  Boxes,
  Package,
  Tag,
  LockKeyhole,
  Search,
  ArrowRight,
  Info,
  ShieldCheck,
  Database,
  PackageOpen,
  X,
} from "lucide-react";
import { requireSession } from "@shared/server/auth/session";
import { database } from "@shared/server/database/client";
import { readWinthorStock } from "@shared/server/winthor/repository";
import {
  PageHeading,
  Pagination,
  dateTime,
} from "@shared/components/admin/Primitives";
import StockFilters, {
  StockRefresh,
} from "@shared/components/admin/winthor/StockFilters";
import StockTable from "@shared/components/admin/winthor/StockTable";
import styles from "@shared/components/admin/winthor/stock.module.css";
const path = "/gestor/winthor/estoque-por-loja/";
const count = (value: number) => new Intl.NumberFormat("pt-BR").format(value);
export default async function WinthorStockPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireSession(["admin", "gestor"]);
  const params = await searchParams;
  const value = (key: string) =>
    typeof params[key] === "string" ? params[key].slice(0, 120) : "";
  const q = value("q"),
    branch = value("branch"),
    stock = ["positive", "zero", "negative", "unknown"].includes(value("stock"))
      ? value("stock")
      : "",
    situation = ["discontinued", "blocked", "excluded"].includes(
      value("situation"),
    )
      ? value("situation")
      : "";
  const data = process.env.DATABASE_URL
    ? await readWinthorStock(database(), q, branch, Number(value("page")), {
        stock,
        situation,
      }).catch(() => null)
    : null;
  const snapshot = data?.snapshot,
    connector = data?.connector,
    summary = data?.summary;
  const stale =
    !!snapshot &&
    Date.now() - new Date(snapshot.completed_at).getTime() > 30 * 60 * 1000;
  const fields = snapshot?.metadata_fields ?? [];
  const href = (changes: Record<string, string>) => {
    const next = new URLSearchParams({
      ...{ q, branch, stock, situation },
      ...changes,
    });
    for (const key of [...next.keys()]) if (!next.get(key)) next.delete(key);
    return `${path}?${next}`;
  };
  const selectedBranch = snapshot?.branches.find((b) => b.code === branch);
  const stockOptions = [
    ["", "Todos", summary?.positions],
    ["positive", "Saldo positivo", summary?.positive],
    ["zero", "Saldo zero", summary?.zero],
    ["negative", "Negativo", summary?.negative],
    ["unknown", "Não informado", summary?.unknown],
  ] as const;
  return (
    <>
      <PageHeading
        eyebrow="WINTHOR · CONSULTA DAS LOJAS"
        title="Estoque por loja"
        description="Produtos, cadastro fiscal e saldos das suas filiais em uma única consulta."
        action={<StockRefresh />}
        filters={
          snapshot ? (
            <StockFilters
              branches={snapshot.branches}
              branch={branch}
              stock={stock}
              situation={situation}
            />
          ) : undefined
        }
      />
      <div className={styles.workspace}>
        {!data ? (
          <div className={styles.notice} data-tone="warning">
            <Info size={18} />
            <p>
              A consulta está temporariamente indisponível. Confira a conexão do
              sistema e a preparação do banco da Gestão Comercial.
            </p>
          </div>
        ) : !snapshot ? (
          <section className={`${styles.panel} ${styles.empty}`}>
            <PackageOpen size={34} />
            <h2>Aguardando a primeira leitura do WinThor</h2>
            <p>
              A equipe administradora prepara a integração. Os produtos e saldos
              aparecem aqui após a primeira leitura completa.
            </p>
          </section>
        ) : (
          <>
            <div
              className={styles.statusBar}
              data-stale={
                stale ||
                !connector?.active ||
                connector?.health === "sync_failed"
              }
            >
              <div>
                <i className={styles.statusDot} />
                <strong>
                  {stale
                    ? "Leitura desatualizada"
                    : !connector?.active
                      ? "Conector inativo"
                      : connector?.health === "sync_failed"
                        ? "Última tentativa com falha"
                        : "Última leitura recebida"}
                </strong>
                <span>·</span>
                <time>{dateTime(snapshot.completed_at)}</time>
                <span>· {snapshot.branches.length} filiais importadas</span>
              </div>
              <span className={styles.readOnly}>
                <ShieldCheck size={14} />
                Somente consulta
              </span>
            </div>
            <div className={styles.summaryGrid}>
              <div className={styles.metric} data-tone="primary">
                <Package size={21} />
                <span>Produtos nesta seleção</span>
                <strong>{count(data.visibleProducts)}</strong>
                <small>Códigos distintos nas filiais</small>
              </div>
              <div className={styles.metric}>
                <Boxes size={21} />
                <span>Posições nesta seleção</span>
                <strong>{count(data.total)}</strong>
                <small>
                  {selectedBranch
                    ? selectedBranch.name
                    : "Produto por filial · sem somar unidades"}
                </small>
              </div>
              <Link
                href={href({
                  situation: situation === "discontinued" ? "" : "discontinued",
                })}
                className={styles.metric}
                data-active={situation === "discontinued"}
                data-tone="warm"
              >
                <Tag size={20} />
                <span>Fora de linha</span>
                <strong>
                  {fields.includes("observation")
                    ? count(summary?.discontinued ?? 0)
                    : "—"}
                </strong>
                <small>
                  {fields.includes("observation")
                    ? "Posições na busca e nas filiais"
                    : "Cadastro aguardando nova leitura"}
                </small>
              </Link>
              <Link
                href={href({
                  situation: situation === "blocked" ? "" : "blocked",
                })}
                className={styles.metric}
                data-active={situation === "blocked"}
                data-tone="danger"
              >
                <LockKeyhole size={20} />
                <span>Com bloqueio informado</span>
                <strong>
                  {fields.includes("blockedFlag") ||
                  fields.includes("blockedQuantity")
                    ? count(summary?.blocked ?? 0)
                    : "—"}
                </strong>
                <small>
                  {fields.includes("blockedFlag") ||
                  fields.includes("blockedQuantity")
                    ? "Posições na busca e nas filiais"
                    : "Bloqueios ainda não consultados"}
                </small>
              </Link>
            </div>
            {session.role === "admin" &&
              (!snapshot.connector_version ||
                /^1\.0\./.test(snapshot.connector_version)) && (
                <div className={styles.notice}>
                  <Database size={17} />
                  <p>
                    <strong>Cadastro complementar pendente.</strong> Confira a
                    versão do conector em{" "}
                    <Link href="/gestor/administracao/winthor/">
                      Administração · Integração WinThor
                    </Link>
                    .
                  </p>
                </div>
              )}
            {(snapshot.missing_descriptions > 0 ||
              snapshot.missing_balances > 0) && (
              <div className={styles.notice} data-tone="warning">
                <Info size={17} />
                <p>
                  {snapshot.missing_descriptions > 0 && (
                    <>
                      <strong>Descrições não informadas na origem:</strong>{" "}
                      {count(snapshot.missing_descriptions)} posições
                      identificadas pelo código.{" "}
                    </>
                  )}
                  {snapshot.missing_balances > 0 && (
                    <>
                      <strong>Saldos não informados na origem:</strong>{" "}
                      {count(snapshot.missing_balances)} posições mostram “Não
                      informado”, sem assumir zero.
                    </>
                  )}
                </p>
              </div>
            )}
            <section className={styles.panel}>
              <div className={styles.panelHeading}>
                <div>
                  <h2>Posições de estoque</h2>
                  <p>
                    {count(data.total)} posições encontradas · clique no produto
                    para abrir a ficha
                  </p>
                </div>
                <form action={path} className={styles.search}>
                  <Search size={16} />
                  <input
                    aria-label="Buscar produto, código, EAN, NCM ou referência"
                    name="q"
                    key={q}
                    defaultValue={q}
                    placeholder="Produto, código, EAN, NCM ou referência"
                    maxLength={120}
                  />
                  {branch && (
                    <input type="hidden" name="branch" value={branch} />
                  )}
                  {stock && <input type="hidden" name="stock" value={stock} />}
                  {situation && (
                    <input type="hidden" name="situation" value={situation} />
                  )}
                  <button aria-label="Pesquisar produtos">
                    <ArrowRight size={17} />
                  </button>
                </form>
              </div>
              <nav className={styles.tabs} aria-label="Filtrar por saldo">
                {stockOptions.map(([key, label, total]) => (
                  <Link
                    key={key}
                    href={href({ stock: key })}
                    aria-current={stock === key ? "page" : undefined}
                    data-state={key || "all"}
                  >
                    {label}
                    <b>{count(total ?? 0)}</b>
                  </Link>
                ))}
              </nav>
              {(q || branch || situation) && (
                <div className={styles.activeFilters}>
                  {q && (
                    <Link href={href({ q: "" })}>
                      Busca: {q}
                      <X size={11} />
                    </Link>
                  )}
                  {selectedBranch && (
                    <Link href={href({ branch: "" })}>
                      {selectedBranch.name}
                      <X size={11} />
                    </Link>
                  )}
                  {situation && (
                    <Link href={href({ situation: "" })}>
                      {
                        {
                          discontinued: "Fora de linha",
                          blocked: "Bloqueio informado",
                          excluded: "Excluídos no cadastro",
                        }[situation]
                      }
                      <X size={11} />
                    </Link>
                  )}
                  <Link href={path}>Limpar consulta</Link>
                </div>
              )}
              {data.rows.length ? (
                <StockTable
                  rows={data.rows}
                  branches={snapshot.branches}
                  fields={fields}
                  observedAt={String(snapshot.observed_at)}
                />
              ) : (
                <div className={styles.empty}>
                  <PackageOpen size={30} />
                  <strong>Nenhum produto encontrado</strong>
                  <p>
                    Ajuste a busca ou os filtros para consultar outras posições.
                  </p>
                </div>
              )}
              <div className={styles.footer}>
                <Pagination
                  page={data.page}
                  pages={data.pages}
                  total={data.total}
                  base={path}
                  params={{ q, branch, stock, situation }}
                />
              </div>
            </section>
            <details className={styles.source}>
              <summary>
                <Info size={14} />
                Origem e significado das informações
              </summary>
              <p>
                Cadastro e saldos da última leitura completa do Oracle,
                observada em {dateTime(String(snapshot.observed_at))}. Saldo
                gerencial, reserva e bloqueios são apresentados conforme
                informados pela origem. Não calcula estoque disponível para
                venda. Fora de linha e bloqueios são exibidos quando informados
                pelos campos consultados, sem ocultar produtos. Fotos do
                catálogo digital são vinculadas somente por SKU único exatamente
                igual ao código WinThor, conforme correspondência confirmada.
                Valores e campos ausentes permanecem identificados.
              </p>
            </details>
          </>
        )}
        {session.role === "admin" && (
          <Link
            className={styles.adminLink}
            href="/gestor/administracao/winthor/"
          >
            <ShieldCheck size={15} /> Administração da integração{" "}
            <ArrowRight size={14} />
          </Link>
        )}
      </div>
    </>
  );
}
