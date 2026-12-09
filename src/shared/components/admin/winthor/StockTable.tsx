"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  PackageOpen,
  LockKeyhole,
  Tag,
  X,
  Barcode,
  Layers,
  Building2,
  FileText,
} from "lucide-react";
import {
  stockQuantity,
  stockStatus,
  productFlags,
  type ProductAttributes,
} from "../../../server/winthor/contract";
import type { readWinthorStock } from "../../../server/winthor/repository";
import WinthorConnector from "../WinthorConnector";
import { cardImage } from "../../../lib/catalog/image";
import styles from "./stock.module.css";
type Row = Awaited<ReturnType<typeof readWinthorStock>>["rows"][number];
export type Branch = { code: string; name: string };
export function branchName(branch: Branch) {
  const prefix = `filial ${branch.code}:`;
  return branch.name.toLowerCase().startsWith(prefix)
    ? branch.name.slice(prefix.length).trim()
    : branch.name;
}
function Photo({
  src,
  name,
  large = false,
}: {
  src: string | null;
  name: string;
  large?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [original, setOriginal] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  const resized = src ? cardImage(src, large ? 720 : 160) : null;
  useEffect(() => {
    // A cached failure can happen before React attaches the error handler.
    if (src && ref.current?.complete && ref.current.naturalWidth === 0) {
      if (!original && resized !== src) setOriginal(true);
      else setFailed(true);
    }
  }, [src, resized, original]);
  return (
    <span className={large ? styles.largePhoto : styles.photo}>
      {src && !failed ? (
        <img
          ref={ref}
          src={original ? src : resized!}
          alt={large ? name : ""}
          loading="lazy"
          decoding="async"
          onError={() => {
            if (!original && resized !== src) setOriginal(true);
            else setFailed(true);
          }}
        />
      ) : (
        <span role="img" aria-label={`Foto indisponível para ${name}`}>
          <PackageOpen size={large ? 52 : 25} />
          <small>Sem foto</small>
        </span>
      )}
    </span>
  );
}
export function Flags({
  attributes,
  fields,
}: {
  attributes: ProductAttributes;
  fields: string[];
}) {
  const flags = productFlags(attributes);
  const otherObservation = !flags.discontinued ? attributes.observation : null;
  const otherBlock =
    attributes.blockedFlag &&
    !["S", "SIM", "N", "NAO", "NÃO"].includes(
      attributes.blockedFlag.toUpperCase(),
    )
      ? attributes.blockedFlag
      : null;
  const known = fields.some((f) =>
    ["observation", "blockedFlag", "blockedQuantity", "excludedAt"].includes(f),
  );
  return (
    <span className={styles.flags}>
      {flags.discontinued && (
        <span className={`${styles.tag} ${styles.discontinued}`}>
          <Tag size={12} />
          Fora de linha
        </span>
      )}
      {flags.blocked && (
        <span className={`${styles.tag} ${styles.blocked}`}>
          <LockKeyhole size={12} />
          Bloqueio informado
        </span>
      )}
      {flags.excluded && (
        <span className={`${styles.tag} ${styles.excluded}`}>
          Excluído no cadastro
        </span>
      )}
      {otherObservation && (
        <span
          className={`${styles.tag} ${styles.excluded}`}
          title={otherObservation}
        >
          Marcação: {otherObservation.slice(0, 30)}
        </span>
      )}
      {otherBlock && (
        <span
          className={`${styles.tag} ${styles.excluded}`}
          title={`Valor de bloqueio no cadastro: ${otherBlock}`}
        >
          Bloqueio: {otherBlock.slice(0, 20)}
        </span>
      )}
      {!flags.discontinued &&
        !flags.blocked &&
        !flags.excluded &&
        !otherObservation &&
        !otherBlock && (
          <span className={styles.neutral}>
            {known ? "Sem marcação importada" : "Situação não consultada"}
          </span>
        )}
    </span>
  );
}
export function ConnectionPanel({ active }: { active: boolean }) {
  const [open, setOpen] = useState(!active);
  return (
    <details
      className={styles.connection}
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>
        <span>
          <Layers size={16} />
          Configuração da conexão
        </span>
        <small>Administração do conector</small>
      </summary>
      <WinthorConnector active={active} />
    </details>
  );
}
function FiscalCode({ value }: { value: string | null | undefined }) {
  return (
    <>
      {value && /^\d{8}$/.test(value)
        ? `${value.slice(0, 4)}.${value.slice(4, 6)}.${value.slice(6)}`
        : value || "—"}
    </>
  );
}
export default function StockTable({
  rows,
  branches,
  fields,
  observedAt,
}: {
  rows: Row[];
  branches: Branch[];
  fields: string[];
  observedAt: string;
}) {
  const [selected, setSelected] = useState<Row | null>(null);
  const branch = (code: string) =>
    branches.find((b) => b.code === code) ?? { code, name: "Filial importada" };
  const color = (code: string) =>
    String(
      Math.max(
        0,
        branches.findIndex((b) => b.code === code),
      ) % 3,
    );
  return (
    <>
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Produto</th>
              <th>Filial</th>
              <th>Cadastro</th>
              <th>NCM</th>
              <th>Estoque</th>
              <th>Situação cadastral</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.branch_code}:${row.product_code}`}>
                <td>
                  <button
                    className={styles.productButton}
                    onClick={() => setSelected(row)}
                    aria-label={`Ver ficha do produto ${row.product_code} na filial ${row.branch_code}`}
                  >
                    <Photo
                      key={row.photo.src}
                      src={row.photo.src}
                      name={row.name || `Produto ${row.product_code}`}
                    />
                    <span className={styles.productCopy}>
                      <strong>
                        {row.name || `Produto ${row.product_code}`}
                      </strong>
                      <span>
                        <code>{row.product_code}</code>
                        <i /> {row.unit || "Unidade não informada"}
                      </span>
                      {!row.name && (
                        <small>Descrição não informada na origem</small>
                      )}
                      {row.photo.status === "ambiguous" && (
                        <small>
                          SKU duplicado no catálogo · foto não vinculada
                        </small>
                      )}
                    </span>
                    <ArrowUpRight size={15} />
                  </button>
                </td>
                <td data-label="Filial">
                  <span
                    className={styles.branch}
                    data-tone={color(row.branch_code)}
                  >
                    <i />
                    {branchName(branch(row.branch_code))}
                  </span>
                  <small className={styles.secondary}>
                    Filial {row.branch_code}
                  </small>
                </td>
                <td data-label="Cadastro">
                  <strong className={styles.cellTitle}>
                    {row.attributes.brand ||
                      (row.attributes.brandCode
                        ? `Marca ${row.attributes.brandCode}`
                        : "—")}
                  </strong>
                  <small className={styles.secondary}>
                    {row.attributes.department ||
                      (row.attributes.departmentCode
                        ? `Departamento ${row.attributes.departmentCode}`
                        : "Cadastro adicional pendente")}
                  </small>
                </td>
                <td data-label="NCM">
                  <code className={styles.ncm}>
                    <FiscalCode value={row.attributes.ncm} />
                  </code>
                  {!row.attributes.ncm && (
                    <small className={styles.secondary}>
                      {fields.includes("ncm")
                        ? "Não informado"
                        : "Aguardando leitura"}
                    </small>
                  )}
                </td>
                <td data-label="Estoque">
                  <strong
                    className={styles.balance}
                    data-state={stockStatus(row.balance)}
                  >
                    {stockQuantity(row.balance)}
                  </strong>
                  <small className={styles.secondary}>
                    Reservado: {stockQuantity(row.reserved)}
                  </small>
                </td>
                <td data-label="Situação cadastral">
                  <Flags attributes={row.attributes} fields={fields} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected && (
        <ProductDialog
          row={selected}
          branches={branches}
          fields={fields}
          observedAt={observedAt}
          close={() => setSelected(null)}
        />
      )}
    </>
  );
}
function ProductDialog({
  row,
  branches,
  fields,
  observedAt,
  close,
}: {
  row: Row;
  branches: Branch[];
  fields: string[];
  observedAt: string;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.showModal();
    return () => {
      ref.current?.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  const text = (key: keyof ProductAttributes) =>
    row.attributes[key] ??
    (fields.includes(key) ? "Não informado" : "Não consultado nesta leitura");
  const sections = [
    {
      title: "Identificação",
      icon: Barcode,
      items: [
        ["Código WinThor", row.product_code],
        ["Código de barras", row.barcode || "Não informado"],
        ["Referência do fabricante", text("reference")],
        ["Unidade", row.unit || "Não informada"],
      ],
    },
    {
      title: "Classificação e fiscal",
      icon: FileText,
      items: [
        ["NCM cadastrado", text("ncm")],
        ["Marca", row.attributes.brand || text("brandCode")],
        ["Departamento", row.attributes.department || text("departmentCode")],
        ["Seção", row.attributes.section || text("sectionCode")],
      ],
    },
    {
      title: "Embalagem",
      icon: PackageOpen,
      items: [
        ["Embalagem cadastrada", text("packaging")],
        ["Fator da embalagem", text("unitsPerCase")],
        ["Peso bruto cadastrado", text("grossWeight")],
        ["Peso líquido cadastrado", text("netWeight")],
      ],
    },
    {
      title: "Fornecedor e situação",
      icon: Building2,
      items: [
        ["Fornecedor", row.attributes.supplier || text("supplierCode")],
        ["Observação do cadastro", text("observation")],
        ["Bloqueio cadastral informado", text("blockedFlag")],
        [
          "Quantidade bloqueada",
          fields.includes("blockedQuantity")
            ? stockQuantity(row.attributes.blockedQuantity ?? null)
            : "Não consultada",
        ],
        [
          "Data de exclusão",
          row.attributes.excludedAt ||
            (fields.includes("excludedAt")
              ? "Não informada"
              : "Não consultada"),
        ],
      ],
    },
  ];
  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-label={`Ficha do produto ${row.product_code}`}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <header className={styles.dialogHeader}>
        <div>
          <span>CADASTRO DO PRODUTO · WINTHOR</span>
          <h2>{row.name || `Produto ${row.product_code}`}</h2>
          <Flags attributes={row.attributes} fields={fields} />
        </div>
        <button
          onClick={close}
          className={styles.close}
          aria-label="Fechar ficha do produto"
        >
          <X size={20} />
        </button>
      </header>
      <div className={styles.dialogBody}>
        <div className={styles.detailIntro}>
          <div>
            <Photo
              key={row.photo.src}
              large
              src={row.photo.src}
              name={row.name || row.product_code}
            />
            <p className={styles.photoSource}>
              {row.photo.status === "matched"
                ? `Foto do catálogo digital · SKU ${row.product_code}`
                : row.photo.status === "ambiguous"
                  ? "SKU duplicado no catálogo. Foto não vinculada."
                  : "Foto não disponível no catálogo para este código."}
            </p>
          </div>
          <div className={styles.detailsGrid}>
            {sections.map((section) => (
              <section key={section.title} className={styles.detailSection}>
                <h3>
                  <section.icon size={16} />
                  {section.title}
                </h3>
                <dl>
                  {section.items.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
        </div>
        {row.name.length > 240 && (
          <section className={styles.detailSection}>
            <h3>Descrição completa na origem</h3>
            <p className={styles.fullDescription}>{row.name}</p>
          </section>
        )}
        <section className={styles.detailSection}>
          <h3>
            <Layers size={16} />
            Estoque nas filiais importadas
          </h3>
          <div className={styles.branchStocks}>
            {row.positions.map((position) => (
              <div key={position.branch_code}>
                <span>
                  {branchName(
                    branches.find((b) => b.code === position.branch_code) ?? {
                      code: position.branch_code,
                      name: `Filial ${position.branch_code}`,
                    },
                  )}
                </span>
                <strong data-state={stockStatus(position.balance)}>
                  {stockQuantity(position.balance)}
                </strong>
                <small>Reservado: {stockQuantity(position.reserved)}</small>
              </div>
            ))}
          </div>
        </section>
        <p className={styles.sourceNote}>
          Consulta do cadastro e do saldo gerencial do WinThor. Leitura da
          origem:{" "}
          {new Intl.DateTimeFormat("pt-BR", {
            dateStyle: "short",
            timeStyle: "short",
            timeZone: "America/Sao_Paulo",
          }).format(new Date(observedAt))}
          . Não calcula estoque disponível para venda. Pesos e fatores são
          exibidos conforme cadastrados, sem conversão de unidades.
        </p>
      </div>
    </dialog>
  );
}
