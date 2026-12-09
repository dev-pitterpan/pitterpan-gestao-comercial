import AdministrationLink from "@shared/components/admin/AdministrationLink";
import Link from "next/link";
import QuickFilters from "@shared/components/admin/QuickFilters";
import { requireSession } from "@shared/server/auth/session";
import { database } from "@shared/server/database/client";
import {
  readCatalogQuality,
  qualityIssues,
} from "@shared/server/admin/catalog-quality";
import {
  PageHeading,
  Pagination,
  dateTime,
} from "@shared/components/admin/Primitives";
import HeaderFilterGroup from "@shared/components/admin/HeaderFilterGroup";
import styles from "@shared/components/admin/DataWorkspace.module.css";
const path = "/gestor/produtos/qualidade/";
export default async function QualityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession(["admin", "gestor"]);
  const params = await searchParams;
  const value = (key: string) =>
    typeof params[key] === "string" ? params[key].slice(0, 200) : "";
  const issue = Object.hasOwn(qualityIssues, value("issue"))
    ? value("issue")
    : "all";
  const data = process.env.DATABASE_URL
    ? await readCatalogQuality(
        database(),
        value("q"),
        issue,
        Number(value("page")),
      ).catch(() => null)
    : null;
  return (
    <>
      <PageHeading
        eyebrow="Catálogo · Qualidade"
        title="Qualidade cadastral"
        description="Identifique pendências no catálogo publicado, com a origem e a data da conferência."
        filters={
          <HeaderFilterGroup
            inline
            label="Pendência"
            activeCount={issue === "all" ? 0 : 1}
          >
            <form action={path} className={styles.filters}>
              <input type="hidden" name="q" value={value("q")} />
              <label>
                Tipo de pendência
                <select name="issue" defaultValue={issue}>
                  <option value="all">Todas as pendências</option>
                  {Object.entries(qualityIssues).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <button className="admin-button">Aplicar</button>
            </form>
          </HeaderFilterGroup>
        }
      />
      <div className={styles.workspace}>
        {!data?.snapshot ? (
          <section className={styles.panel}>
            <h2>O catálogo ainda não está disponível para conferência</h2>
            <p className={styles.muted}>
              Conclua uma sincronização do catálogo para analisar o snapshot
              publicado. Falha de consulta não é ausência de pendências.
            </p>
            <AdministrationLink className="admin-button">
              Ver sincronizações
            </AdministrationLink>
          </section>
        ) : (
          <>
            <div className={styles.notice}>
              Origem: versão publicada de {data.snapshot.store_domain},
              publicado em {dateTime(data.snapshot.completed_at)}. A análise
              cobre {data.summary.products} produtos e {data.summary.variants}{" "}
              variantes publicadas neste catálogo; não representa produtos fora
              desse snapshot. Nenhum cadastro é alterado automaticamente.
              {!data.snapshot.html_checked && (
                <>
                  <br />
                  <strong>
                    A verificação do HTML estará disponível após a próxima
                    sincronização do catálogo.
                  </strong>
                </>
              )}
            </div>
            <QuickFilters
              label="Filtrar pendências do catálogo"
              items={[
                ["all", "Todas as pendências"],
                ...Object.entries(qualityIssues),
              ].map(([key, label]) => ({
                key,
                label,
                count: data.facets[key],
                active: issue === key,
                tone:
                  key === "duplicate"
                    ? "danger"
                    : key === "all"
                      ? "info"
                      : "warning",
                href: `${path}?${new URLSearchParams({ q: value("q"), issue: key })}`,
              }))}
            />
            <section className={styles.panel}>
              <div className={styles.intro}>
                <div>
                  <h2>Fila de revisão cadastral</h2>
                  <p>
                    As ocorrências podem se sobrepor. SKU repetido pede
                    conferência do vínculo antes de qualquer correção.
                  </p>
                </div>
                <form className={styles.filters} action={path}>
                  <input type="hidden" name="issue" value={issue} />
                  <label>
                    <span className="admin-sr-only">Buscar produto ou SKU</span>
                    <input
                      name="q"
                      defaultValue={value("q")}
                      placeholder="Nome ou SKU"
                      maxLength={200}
                    />
                  </label>
                  <button className="admin-button">Buscar</button>
                </form>
              </div>
              {data.rows.length ? (
                <div className={styles.scroll}>
                  <table className={`${styles.table} ${styles.cardsTable}`}>
                    <thead>
                      <tr>
                        <th>Produto</th>
                        <th>Categoria / marca</th>
                        <th>Pendências</th>
                        <th>Origem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.map((row) => (
                        <tr key={row.id}>
                          <td>
                            <div className={styles.product}>
                              {row.image_url && (
                                <img
                                  className={styles.thumb}
                                  src={row.image_url}
                                  alt=""
                                  loading="lazy"
                                />
                              )}
                              <span>
                                {row.name}
                                <small>SKU {row.sku || "não informado"}</small>
                              </span>
                            </div>
                          </td>
                          <td data-label="Categoria / marca">
                            {row.category}
                            <small>{row.vendor || "Marca não informada"}</small>
                          </td>
                          <td data-label="Pendências">
                            {row.issues.map((key) => (
                              <span key={key} className={styles.tag}>
                                {qualityIssues[key]}
                              </span>
                            ))}
                          </td>
                          <td>
                            <a
                              href={`https://${data.snapshot!.store_domain}/admin/products/${row.product_id.split("/").at(-1)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Revisar na Shopify ↗
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className={styles.empty}>
                  Nenhuma ocorrência encontrada para os critérios escolhidos
                  nesta versão.
                </p>
              )}
              <Pagination
                page={data.page}
                pages={data.pages}
                total={data.total}
                base={path}
                params={{ q: value("q"), issue }}
              />
            </section>
          </>
        )}
      </div>
    </>
  );
}
