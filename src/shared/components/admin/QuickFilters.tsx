import Link from "next/link";
export type QuickFilter = {
  key: string;
  label: string;
  href: string;
  count?: string | number | null;
  active?: boolean;
  tone?: "info" | "success" | "warning" | "danger" | "neutral";
};
export default function QuickFilters({
  items,
  label,
}: {
  items: QuickFilter[];
  label: string;
}) {
  return (
    <nav className="erp-quick-filters" aria-label={label}>
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          scroll={false}
          aria-current={item.active ? "page" : undefined}
          data-tone={item.tone || "info"}
        >
          <span>{item.label}</span>
          {item.count !== undefined && (
            <b>
              {item.count === null
                ? "—"
                : typeof item.count === "number"
                  ? item.count.toLocaleString("pt-BR")
                  : item.count}
            </b>
          )}
        </Link>
      ))}
    </nav>
  );
}
