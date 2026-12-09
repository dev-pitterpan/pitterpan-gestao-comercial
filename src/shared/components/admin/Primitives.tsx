import AdministrationLink from "./AdministrationLink";
import TablePagination from "./TablePagination";
import ContentCategories from "./ContentCategories";
import RoutineIdentifier from "./RoutineIdentifier";
import WorkspaceQueryControls from "./WorkspaceQueryControls";
import { ArrowUpRight, Database, Info } from "lucide-react";
import type { AdminContext } from "../../server/admin/repository";
export const number = (value: number | null | undefined) =>
  value === null || value === undefined
    ? "—"
    : new Intl.NumberFormat("pt-BR").format(value);
export function PageHeading({
  eyebrow,
  title,
  description,
  action,
  filters,
  navigationAction,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  filters?: React.ReactNode;
  navigationAction?: React.ReactNode;
}) {
  return (
    <>
      <header className="admin-page-heading">
        <div className="admin-page-heading-copy">
          {eyebrow && <span className="admin-eyebrow">{eyebrow}</span>}
          <div className="admin-page-title-row">
            <h1>{title}</h1>
            <RoutineIdentifier />
          </div>
          {description && <p>{description}</p>}
        </div>
        {action && <div className="admin-page-heading-controls">{action}</div>}
      </header>
      <div
        id="workspace-header-query"
        className="workspace-header-query erp-query-toolbar"
      />
      {(filters || navigationAction) && (
        <WorkspaceQueryControls>
          {filters}
          {navigationAction && (
            <div className="erp-query-actions">{navigationAction}</div>
          )}
        </WorkspaceQueryControls>
      )}
      <ContentCategories />
    </>
  );
}
export function DataNotice({ context }: { context: AdminContext }) {
  return context.notice ? (
    <div className="admin-data-notice" role="status">
      <Database size={19} />
      <div>
        <strong>
          {context.source === "json"
            ? "Catálogo local"
            : "Preparando os dados da sua loja"}
        </strong>
        <span>{context.notice}</span>
      </div>
      <AdministrationLink>
        Ver integração <ArrowUpRight size={15} />
      </AdministrationLink>
    </div>
  ) : null;
}
export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="admin-empty">
      <span>
        <Info size={25} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
export function Pagination({
  page,
  pages,
  total,
  base,
  params = {},
}: {
  page: number;
  pages: number;
  total: number;
  base: string;
  params?: Record<string, string>;
}) {
  function href(p: number) {
    return `${base}?${new URLSearchParams({ ...params, page: String(p) })}`;
  }
  return (
    <TablePagination
      label="Páginas de registros"
      page={page}
      pages={pages}
      range={`${number(total)} registros`}
      hrefs={{
        previous: page > 1 ? href(page - 1) : undefined,
        next: page < pages ? href(page + 1) : undefined,
      }}
    />
  );
}

export const dateTime = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("pt-BR", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "America/Sao_Paulo",
      }).format(new Date(value))
    : "—";
export const statusLabels: Record<string, string> = {
  loading: "Em preparação",
  ready: "Pronta para revisar",
  active: "Publicada",
  failed: "Falha na importação",
  retired: "Versão anterior",
};
