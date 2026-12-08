"use client";
import { useEffect, useState } from "react";
import { RefreshCw, TriangleAlert } from "lucide-react";

type Event = {
  delivery_id: string;
  topic: string;
  order_id: string;
  attempts: number;
  received_at: string;
  last_error: string | null;
  last_error_at: string | null;
};
const formatDate = (value: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));

export default function SalesExceptions() {
  const [events, setEvents] = useState<Event[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function load() {
    const response = await fetch("/api/admin/sales/events/", {
      cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.error || "Falha ao consultar eventos.");
    setEvents(data.events);
  }
  useEffect(() => {
    load().catch((error) => setMessage(error.message));
  }, []);

  async function retry() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/sales/events/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deliveryIds: events.map((event) => event.delivery_id),
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Falha ao reprocessar eventos.");
      setMessage(`${data.requeued} evento(s) recolocado(s) na fila.`);
      await load();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Falha ao reprocessar eventos.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!events.length && !message) return null;
  return (
    <section className="admin-panel" aria-labelledby="sales-exceptions-title">
      <header>
        <div>
          <span className="admin-eyebrow">INTEGRAÇÃO SHOPIFY</span>
          <h2 id="sales-exceptions-title">Eventos que precisam de atenção</h2>
        </div>
        <TriangleAlert size={20} aria-hidden="true" />
      </header>
      {events.length ? (
        <>
          <p>
            {events.length} evento(s) atingiram o limite de tentativas. Confira
            a causa antes de reprocessar.
          </p>
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Evento</th>
                  <th>Última falha</th>
                  <th>Tentativas</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.delivery_id}>
                    <td>{event.order_id}</td>
                    <td>{event.topic}</td>
                    <td>
                      {event.last_error || "Causa não registrada"}
                      {event.last_error_at && (
                        <small>{formatDate(event.last_error_at)}</small>
                      )}
                    </td>
                    <td>{event.attempts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            className="admin-button"
            type="button"
            disabled={busy}
            onClick={retry}
          >
            <RefreshCw size={16} aria-hidden="true" />{" "}
            {busy ? "Recolocando na fila…" : "Reprocessar eventos"}
          </button>
        </>
      ) : (
        <p>{message}</p>
      )}
      {events.length > 0 && message && <p role="status">{message}</p>}
    </section>
  );
}
