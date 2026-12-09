"use client";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import WinthorConnector from "./WinthorConnector";

export default function WinthorSettings({ active }: { active: boolean }) {
  const [open, setOpen] = useState(!active);
  return (
    <details
      className="erp-connector-settings"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>
        <ShieldCheck size={17} />
        <span>Chave e configuração do computador</span>
        <small>{active ? "Conector configurado" : "Preparar conexão"}</small>
      </summary>
      <WinthorConnector active={active} />
    </details>
  );
}
