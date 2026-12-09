"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronRight,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  X,
} from "lucide-react";
import type { Role } from "../../server/auth/permissions";
import {
  visibleWorkspaces,
  workspaceForRoute,
  activeRoutine,
} from "../../lib/admin/workspace-navigation";
import { ErpNavigation } from "./WorkspaceNavigation";
import PartyExperience from "./PartyExperience";
import { ContentAccess } from "./ContentCategories";
import { catalogDocumentClasses } from "../../lib/catalog/document-theme";

import { commercialModule } from "../../lib/admin/commercial-modules";

export default function DashboardShell({
  children,
  user,
}: {
  children: ReactNode;
  user: { name: string; email: string; role: Role };
}) {
  const pathname = usePathname() || "/gestor/",
    params = useSearchParams();
  const modules = visibleWorkspaces(user.role);
  const activeModule = workspaceForRoute(
    modules,
    pathname,
    new URLSearchParams(params),
  );
  const [expanded, setExpanded] = useState(true);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [leaving, setLeaving] = useState(false),
    [error, setError] = useState("");
  const sidebarRef = useRef<HTMLElement>(null);
  const routine = activeRoutine(modules, pathname, new URLSearchParams(params));
  const title =
    commercialModule(pathname)?.label || routine?.label || "Central de gestão";
  useEffect(() => {
    // Remove only catalog-specific classes; never erase the Next.js Geist font class.
    for (const element of [document.documentElement, document.body])
      element.className = catalogDocumentClasses(element.className);
  }, []);
  useEffect(() => {
    setOpen(false);
    setQuery("");
  }, [pathname, params, activeModule.id]);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement,
      previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const controls = () =>
      [
        ...(sidebarRef.current?.querySelectorAll<HTMLElement>(
          'a[href],button:not(:disabled),input:not(:disabled),[tabindex="0"]',
        ) || []),
      ].filter((node) => node.getClientRects().length);
    controls()[0]?.focus();
    function keydown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
      if (event.key !== "Tab") return;
      const nodes = controls(),
        first = nodes[0],
        last = nodes.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    function resize() {
      if (window.matchMedia("(min-width: 981px)").matches) setOpen(false);
    }
    document.addEventListener("keydown", keydown);
    window.addEventListener("resize", resize);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", keydown);
      window.removeEventListener("resize", resize);
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
    };
  }, [open]);
  useEffect(() => {
    function search(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setExpanded(true);
        setOpen(window.innerWidth <= 980);
        requestAnimationFrame(() =>
          sidebarRef.current?.querySelector<HTMLInputElement>("input")?.focus(),
        );
      }
    }
    document.addEventListener("keydown", search);
    return () => document.removeEventListener("keydown", search);
  }, []);
  async function logout() {
    setLeaving(true);
    try {
      const response = await fetch("/api/auth/logout/", { method: "POST" });
      if (!response.ok) throw new Error();
      location.assign("/login/");
    } catch {
      setError("Não foi possível sair. Tente novamente.");
      setLeaving(false);
    }
  }
  function showMobile() {
    setExpanded(true);
    setOpen(true);
  }
  return (
    <PartyExperience
      className={`workspace-shell erp-suite${expanded ? "" : " is-nav-collapsed"}`}
    >
      <a className="admin-skip-link" href="#admin-main">
        Ir para o conteúdo
      </a>
      {open && (
        <button
          className="workspace-nav-shade"
          aria-label="Fechar navegação"
          tabIndex={-1}
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        ref={sidebarRef}
        className={`workspace-navigation${open ? " is-open" : ""}`}
        id="workspace-navigation"
        aria-label="Navegação administrativa"
        role={open ? "dialog" : undefined}
        aria-modal={open ? true : undefined}
      >
        <button
          className="workspace-mobile-close"
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Fechar menu"
        >
          <X size={19} />
        </button>
        <ErpNavigation
          modules={modules}
          active={activeModule.id}
          expanded={expanded}
          expand={() => setExpanded(true)}
          query={query}
          setQuery={setQuery}
          close={() => setOpen(false)}
          footer={
            <>
              <a className="erp-user" href="/gestor/minha-conta/">
                <span>{user.name.trim().slice(0, 1)}</span>
                <div>
                  <strong>{user.name}</strong>
                  <small>
                    {user.role === "admin"
                      ? "Administrador"
                      : user.role === "atendimento"
                        ? "Atendimento"
                        : "Gestor"}
                  </small>
                </div>
              </a>
              <button
                className="workspace-logout"
                type="button"
                onClick={logout}
                disabled={leaving}
                aria-label="Sair da conta"
                title="Sair da conta"
              >
                <LogOut size={16} />
              </button>
            </>
          }
        />
      </aside>
      <div className="workspace-main" inert={open ? true : undefined}>
        <header className="workspace-header">
          <div className="workspace-header-location">
            <button
              className="workspace-desktop-toggle"
              type="button"
              aria-label={expanded ? "Recolher rotinas" : "Expandir rotinas"}
              aria-expanded={expanded}
              aria-controls="workspace-routines"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? (
                <PanelLeftClose size={19} />
              ) : (
                <PanelLeftOpen size={19} />
              )}
            </button>
            <button
              className="workspace-mobile-toggle"
              type="button"
              aria-label="Abrir menu"
              aria-expanded={open}
              aria-controls="workspace-navigation"
              onClick={showMobile}
            >
              <Menu size={21} />
            </button>
            <div>
              <span>
                Pitter Pan <ChevronRight size={11} /> {activeModule.label}
              </span>
              <strong>
                {routine && (
                  <span
                    className="workspace-header-code"
                    aria-label={`Rotina ${routine.code}`}
                  >
                    {routine.code}
                  </span>
                )}
                {title}
              </strong>
            </div>
          </div>
          <button
            type="button"
            className="erp-command"
            onClick={() => {
              setOpen(window.innerWidth <= 980);
              setExpanded(true);
              requestAnimationFrame(() =>
                sidebarRef.current
                  ?.querySelector<HTMLInputElement>("input")
                  ?.focus(),
              );
            }}
            aria-label="Buscar rotina no sistema"
          >
            <span>Buscar no sistema…</span>
            <kbd>Ctrl K</kbd>
          </button>
        </header>
        {error && (
          <p className="workspace-error" role="alert">
            {error}
          </p>
        )}
        <main className="admin-content" id="admin-main" tabIndex={-1}>
          <ContentAccess.Provider value={user.role}>
            {children}
          </ContentAccess.Provider>
        </main>
        <footer className="workspace-footer">
          <span>Pitter Pan Festas · Gestão Comercial</span>
          <div className="workspace-footer-controls">
            <span>
              <ShieldCheck size={13} /> Área da equipe
            </span>
          </div>
        </footer>
      </div>
    </PartyExperience>
  );
}
