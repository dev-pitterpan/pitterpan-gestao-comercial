import Link from "next/link";
import {
  DatabaseZap,
  Monitor,
  PackageCheck,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";
import { requireSession } from "@shared/server/auth/session";
import { database } from "@shared/server/database/client";
import { readWinthorConnection } from "@shared/server/winthor/repository";
import {
  PageHeading,
  dateTime,
  number,
} from "@shared/components/admin/Primitives";
import WinthorSettings from "@shared/components/admin/WinthorSettings";

export default async function WinthorAdministration() {
  await requireSession(["admin"]);
  const data = process.env.DATABASE_URL
    ? await readWinthorConnection(database()).catch(() => null)
    : null;
  const connector = data?.connector,
    snapshot = data?.snapshot;
  const outdated =
    !!snapshot &&
    (!snapshot.connector_version || /^1\.0\./.test(snapshot.connector_version));
  return (
    <>
      <PageHeading
        eyebrow="ADMINISTRAÇÃO · INTEGRAÇÕES"
        title="Integração WinThor"
        description="Administre o computador autorizado, a versão do conector e o recebimento das leituras."
        action={
          <Link
            className="admin-button"
            href="/gestor/winthor/estoque-por-loja/"
          >
            <PackageCheck size={16} /> Abrir estoque por loja{" "}
            <ArrowUpRight size={14} />
          </Link>
        }
      />
      <div className="erp-admin-workspace">
        <div className="erp-integration-banner">
          <ShieldCheck size={20} />
          <div>
            <strong>WinThor protegido · somente consulta</strong>
            <p>
              A configuração pertence à Gestão Comercial. O conector mantém
              acesso de leitura ao Oracle e não altera o cadastro, os saldos ou
              a estrutura do WinThor.
            </p>
          </div>
          <span className="admin-badge green">Acesso de administrador</span>
        </div>
        <div className="erp-integration-grid">
          <section className="admin-panel erp-integration-card">
            <Monitor size={20} />
            <span>Computador autorizado</span>
            <strong>{connector?.name || "Ainda não configurado"}</strong>
            <small>
              {connector?.active ? "Chave ativa" : "Sem chave ativa"} · Último
              contato: {dateTime(connector?.last_seen_at || null)}
            </small>
          </section>
          <section className="admin-panel erp-integration-card">
            <DatabaseZap size={20} />
            <span>Versão da última leitura</span>
            <strong>{snapshot?.connector_version || "Não informada"}</strong>
            <small>
              {outdated
                ? "Atualização cadastral disponível na versão 1.1.0"
                : "Versão informada pelo conector na última publicação"}
            </small>
          </section>
          <section className="admin-panel erp-integration-card">
            <PackageCheck size={20} />
            <span>Última publicação completa</span>
            <strong>
              {snapshot
                ? `${number(snapshot.received_rows)} posições`
                : "Aguardando leitura"}
            </strong>
            <small>
              {dateTime(snapshot?.completed_at || null)} ·{" "}
              {snapshot?.branches.length || 0} filiais
            </small>
          </section>
        </div>
        {!data && (
          <p className="admin-data-notice" role="status">
            Não foi possível consultar o estado da integração. Confira a
            preparação do banco da Gestão Comercial.
          </p>
        )}
        <section className="admin-panel erp-update-guide">
          <header>
            <div>
              <span className="admin-eyebrow">MANUTENÇÃO DO CONECTOR</span>
              <h2>Atualização do computador</h2>
            </div>
            <a
              className="admin-button"
              href="/integrations/winthor/conector-winthor.zip?v=1.1.0"
              download
            >
              Baixar versão 1.1.0 <ArrowUpRight size={14} />
            </a>
          </header>
          <p>
            Atualizações do site e leituras periódicas dispensam substituir
            arquivos. Uma nova versão local é necessária quando mudam as
            consultas ou o protocolo do conector.
          </p>
          <ol>
            <li>Feche a janela do conector e extraia o ZIP em outra pasta.</li>
            <li>
              Substitua somente <code>core.mjs</code> e{" "}
              <code>connector.mjs</code> na pasta original.
            </li>
            <li>
              Preserve <code>config.json</code>, <code>segredos.json</code> e{" "}
              <code>node_modules</code>. Abra <code>Iniciar.cmd</code> com a
              mesma conta Windows.
            </li>
          </ol>
          <p className="admin-inline-note">
            Mantenha a chave atual ao atualizar. As leituras continuam a cada
            dez minutos enquanto o computador e o conector estiverem ligados e
            conectados à rede da empresa.
          </p>
        </section>
        <WinthorSettings active={!!connector?.active} />
        <section className="admin-panel">
          <header>
            <h2>Campos e origem da consulta</h2>
          </header>
          <p className="admin-inline-note">
            Saldo gerencial: PCEST.QTESTGER; reservado: QTRESERV; quantidade
            bloqueada: QTBLOQUEADA. NCM: PCPRODUT.NBM; fora de linha: OBS2;
            marcação de bloqueio: BLOQUEIO; exclusão cadastral: DTEXCLUSAO,
            quando disponíveis ao usuário de consulta. O painel não calcula
            disponibilidade para venda.
          </p>
          <p className="admin-inline-note">
            Campos consultados na última leitura:{" "}
            {snapshot?.metadata_fields.join(", ") ||
              "Cadastro complementar ainda não consultado"}
            .
          </p>
        </section>
      </div>
    </>
  );
}
