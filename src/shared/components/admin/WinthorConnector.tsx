"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Download, KeyRound, RefreshCw, Unplug } from "lucide-react";
import styles from "./DataWorkspace.module.css";
export default function WinthorConnector({ active }: { active: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("Meu computador"),
    [token, setToken] = useState(""),
    [pending, setPending] = useState(false),
    [message, setMessage] = useState("");
  async function change(remove = false) {
    setPending(true);
    setMessage("");
    setToken("");
    try {
      const response = await fetch("/api/admin/winthor/connectors/", {
        method: remove ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        ...(!remove ? { body: JSON.stringify({ name }) } : {}),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error || "Não foi possível configurar o conector.",
        );
      if (result.token) setToken(result.token);
      setMessage(
        remove
          ? "Conector revogado. A última leitura continua identificada no painel."
          : "Chave criada. Copie para o configurador do computador; ela só aparece nesta sessão.",
      );
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível configurar o conector.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <section className={styles.panel}>
      <div className={styles.intro}>
        <div>
          <h2>Conectar seu computador ao WinThor</h2>
          <p>
            Configuração inicial para Windows. Separe o endereço do Oracle, o
            usuário de consulta e a senha do banco.
          </p>
        </div>
        <a
          className="admin-button"
          href="/integrations/winthor/conector-winthor.zip"
          download
        >
          <Download size={16} />
          Baixar conector Windows
        </a>
      </div>
      <ol className={styles.setupSteps}>
        <li>
          <strong>Prepare a chave do computador.</strong> Ela autoriza o envio
          de estoque para este sistema. Uma nova chave substitui a anterior.
        </li>
        <li>
          <strong>Extraia o ZIP e abra Configurar.cmd.</strong> O configurador
          testa a conexão, mostra as filiais encontradas e pede a seleção.
          Node.js 24 ou superior é necessário.
        </li>
        <li>
          <strong>Confira os saldos e abra Iniciar.cmd.</strong> Mantenha a
          janela aberta e o computador conectado à rede da empresa para
          atualizar a cada dez minutos.
        </li>
      </ol>
      <div className={styles.filters}>
        <label>
          Nome do computador
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
          />
        </label>
        <button
          className="admin-button admin-button-primary"
          onClick={() => change()}
          disabled={pending || name.trim().length < 2}
        >
          <KeyRound size={15} />
          {active
            ? "Substituir chave do computador"
            : "Gerar chave do computador"}
        </button>
        {active && (
          <button
            className="admin-button"
            onClick={() => change(true)}
            disabled={pending}
          >
            <Unplug size={15} />
            Revogar conector
          </button>
        )}
        <button className="admin-button" onClick={() => router.refresh()}>
          <RefreshCw size={15} />
          Conferir conexão
        </button>
      </div>
      {message && (
        <p className={styles.muted} role="status">
          {message}
        </p>
      )}
      {token && (
        <div className={styles.connectorKey}>
          <label>
            Chave para colar em Configurar.cmd
            <input
              readOnly
              value={token}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <button
            className="admin-button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(token);
                setMessage(
                  "Chave copiada. Cole no configurador do computador.",
                );
              } catch {
                setMessage(
                  "Selecione a chave acima e copie para o configurador.",
                );
              }
            }}
          >
            <Copy size={15} />
            Copiar chave
          </button>
        </div>
      )}
    </section>
  );
}
