"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  paginationPages,
  paginationHref,
  requestedPage,
} from "../../lib/admin/pagination";
import "./table-pagination.css";

type Navigation =
  | { hrefs: { previous?: string; next?: string }; pageParam?: string }
  | { onPageChange: (page: number) => void };
export default function TablePagination(
  props: {
    label: string;
    page: number;
    pages: number;
    range?: string;
    busy?: boolean;
    compact?: boolean;
  } & Navigation,
) {
  const { label, range, busy = false } = props;
  const pages = Math.max(1, Math.floor(props.pages) || 1);
  const page = Math.max(1, Math.min(pages, Math.floor(props.page) || 1));
  const [draft, setDraft] = useState(String(page));
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const router = useRouter();
  useEffect(() => {
    setDraft(String(page));
    setError("");
  }, [page, pages]);
  const source =
    "hrefs" in props ? props.hrefs.next || props.hrefs.previous : undefined;
  const href = (target: number) =>
    source
      ? paginationHref(
          source,
          target,
          "pageParam" in props ? props.pageParam : undefined,
        )
      : undefined;
  function navigate(target: number) {
    if (busy || target === page) return;
    if ("onPageChange" in props) props.onPageChange(target);
    else {
      const url = href(target);
      if (url) router.push(url, { scroll: false });
    }
  }
  function jump() {
    const target = requestedPage(draft, pages);
    if (target === null) {
      setError(`Informe uma página de 1 a ${pages}.`);
      input.current?.focus();
      return;
    }
    setError("");
    navigate(target);
  }
  function control(
    target: number,
    text: string,
    content: React.ReactNode,
    current = false,
  ) {
    const disabled = busy || target < 1 || target > pages || current;
    const className = `admin-button pagination-page${current ? " is-current" : ""}`;
    const link = href(target);
    return link && !disabled ? (
      <Link className={className} href={link} scroll={false} aria-label={text}>
        {content}
      </Link>
    ) : (
      <button
        type="button"
        className={className}
        disabled={disabled}
        aria-label={text}
        aria-current={current ? "page" : undefined}
        onClick={() => navigate(target)}
      >
        {content}
      </button>
    );
  }
  return (
    <nav
      className={`admin-table-pagination numbered-pagination${props.compact ? " is-compact" : ""}`}
      aria-label={label}
      aria-busy={busy}
      data-pagination-control
    >
      <div className="pagination-summary" role="status">
        <span>{busy ? "Atualizando resultados…" : range}</span>
        <small>
          Página {page.toLocaleString("pt-BR")} de{" "}
          {pages.toLocaleString("pt-BR")}
        </small>
      </div>
      <div className="pagination-navigation">
        <div className="pagination-numbers">
          {control(
            page - 1,
            "Página anterior",
            <ChevronLeft size={16} aria-hidden="true" />,
          )}
          {paginationPages(page, pages, props.compact).map((item, index) =>
            item === "gap" ? (
              <span
                key={`gap-${index}`}
                className="pagination-gap"
                aria-hidden="true"
              >
                …
              </span>
            ) : (
              <span key={item}>
                {control(
                  item,
                  `Página ${item}`,
                  item.toLocaleString("pt-BR"),
                  item === page,
                )}
              </span>
            ),
          )}
          {control(
            page + 1,
            "Próxima página",
            <ChevronRight size={16} aria-hidden="true" />,
          )}
        </div>
        {pages > 1 && (
          <div
            className="pagination-jump"
            role="group"
            aria-label="Acesso direto à página"
          >
            <label htmlFor={id}>Ir para</label>
            <input
              ref={input}
              id={id}
              type="number"
              inputMode="numeric"
              min={1}
              max={pages}
              step={1}
              value={draft}
              disabled={busy}
              aria-label="Ir para página"
              aria-invalid={!!error}
              aria-describedby={error ? `${id}-error` : undefined}
              onChange={(event) => {
                setDraft(event.target.value);
                setError("");
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  event.stopPropagation();
                  jump();
                }
              }}
            />
            <button
              type="button"
              className="admin-button"
              disabled={busy}
              onClick={jump}
            >
              Ir
            </button>
          </div>
        )}
      </div>
      {error && (
        <span className="pagination-error" role="alert" id={`${id}-error`}>
          {error}
        </span>
      )}
    </nav>
  );
}
