"use client";
import { useState } from "react";
import { RefreshCw } from "lucide-react";
export default function RefreshMovements() {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  return (
    <div>
      <button
        className="admin-button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMessage("");
          try {
            const response = await fetch("/api/admin/sales/transactions/", {
              method: "POST",
            });
            const result = await response.json();
            if (!response.ok)
              throw Error(result.error || "Não foi possível iniciar.");
            setMessage(
              "Conferência iniciada. Os pedidos continuam sendo processados em segundo plano; atualize a página para acompanhar.",
            );
          } catch (error) {
            setMessage(
              error instanceof Error ? error.message : "Falha de conexão.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <RefreshCw size={14} />{" "}
        {busy ? "Iniciando…" : "Conferir transações pendentes"}
      </button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
