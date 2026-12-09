"use client";
import Link, { useLinkStatus } from "next/link";
import {
  Fragment,
  useId,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Boxes,
  CalendarDays,
  ChartNoAxesCombined,
  Settings2,
  DatabaseZap,
  CircleDollarSign,
  ReceiptText,
  Medal,
  MapPinned,
  BadgePercent,
  BookOpen,
  Images,
  ArrowLeftRight,
  RefreshCw,
  Users,
  UserRound,
  BarChart3,
  Search,
  X,
  ArrowUpRight,
  LoaderCircle,
  ChevronDown,
} from "lucide-react";
import {
  routineActive,
  routineHref,
  searchRoutines,
  type Workspace,
  type Routine,
} from "../../lib/admin/workspace-navigation";
import {
  commercialModule,
  commercialModuleLink,
} from "../../lib/admin/commercial-modules";

type NavMarkProps = {
  size: number;
  strokeWidth: number;
  "aria-hidden"?: boolean | "true" | "false";
};

function ShopifyNavMark({ size, "aria-hidden": hidden }: NavMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={hidden}
    >
      <path d="M15.337 23.979l7.216-1.561s-2.604-17.613-2.625-17.73c-.018-.116-.114-.192-.211-.192s-1.929-.136-1.929-.136-1.275-1.274-1.439-1.411c-.045-.037-.075-.057-.121-.074l-.914 21.104h.023zM11.71 11.305s-.81-.424-1.774-.424c-1.447 0-1.504.906-1.504 1.141 0 1.232 3.24 1.715 3.24 4.629 0 2.295-1.44 3.76-3.406 3.76-2.354 0-3.54-1.465-3.54-1.465l.646-2.086s1.245 1.066 2.28 1.066c.675 0 .975-.545.975-.932 0-1.619-2.654-1.694-2.654-4.359-.034-2.237 1.571-4.416 4.827-4.416 1.257 0 1.875.361 1.875.361l-.945 2.715-.02.01zM11.17.83c.136 0 .271.038.405.135-.984.465-2.064 1.639-2.508 3.992-.656.213-1.293.405-1.889.578C7.697 3.75 8.951.84 11.17.84V.83zm1.235 2.949v.135c-.754.232-1.583.484-2.394.736.466-1.777 1.333-2.645 2.085-2.971.193.501.309 1.176.309 2.1zm.539-2.234c.694.074 1.141.867 1.429 1.755-.349.114-.735.231-1.158.366v-.252c0-.752-.096-1.371-.271-1.871v.002zm2.992 1.289c-.02 0-.06.021-.078.021s-.289.075-.714.21c-.423-1.233-1.176-2.37-2.508-2.37h-.115C12.135.209 11.669 0 11.265 0 8.159 0 6.675 3.877 6.21 5.846c-1.194.365-2.063.636-2.16.674-.675.213-.694.232-.772.87-.075.462-1.83 14.063-1.83 14.063L15.009 24l.927-21.166z" />
    </svg>
  );
}

function PitterPanNavMark({ size, "aria-hidden": hidden }: NavMarkProps) {
  const filter = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden={hidden}>
      <defs>
        <filter id={filter} colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="
            .16 .54 .05 0 .25
            .13 .43 .04 0 .40
            .09 .32 .04 0 .55
            0 0 0 1 0"
          />
        </filter>
      </defs>
      <image
        href="/assets/images/brand/pitter-pan-logo.svg"
        width="24"
        height="24"
        filter={`url(#${filter})`}
      />
    </svg>
  );
}

const icons = {
  dashboard: LayoutDashboard,
  cart: ShoppingCart,
  package: Package,
  boxes: Boxes,
  calendar: CalendarDays,
  chart: ChartNoAxesCombined,
  settings: Settings2,
  database: DatabaseZap,
  wallet: CircleDollarSign,
  receipt: ReceiptText,
  medal: Medal,
  map: MapPinned,
  offer: BadgePercent,
  book: BookOpen,
  image: Images,
  transfer: ArrowLeftRight,
  sync: RefreshCw,
  users: Users,
  user: UserRound,
  report: BarChart3,
  shopify: ShopifyNavMark,
  store: PitterPanNavMark,
};
function Pending() {
  const { pending } = useLinkStatus();
  return pending ? (
    <LoaderCircle
      className="workspace-nav-pending"
      size={14}
      aria-label="Abrindo seção"
    />
  ) : null;
}
/** One compact, permission-filtered navigation tree for the ERP workspace. */
export function ErpNavigation({
  modules,
  active,
  query,
  setQuery,
  close,
  expanded,
  expand,
  footer,
}: {
  modules: Workspace[];
  active: string;
  query: string;
  setQuery: (value: string) => void;
  close: () => void;
  expanded: boolean;
  expand: () => void;
  footer: ReactNode;
}) {
  const pathname = usePathname() || "/gestor/",
    params = new URLSearchParams(useSearchParams()),
    router = useRouter();
  const navigationQuery = params.toString();
  const navigation = useRef<HTMLElement>(null);
  const [opened, setOpened] = useState(active);
  useEffect(() => setOpened(active), [active, pathname]);
  const results = query.trim() ? searchRoutines(modules, query) : null;
  useEffect(() => {
    const tree = navigation.current;
    if (!tree || !expanded || query.trim() || !opened) return;
    const group = tree.querySelector<HTMLElement>(`#erp-nav-${opened}`);
    const target =
      group?.querySelector<HTMLElement>('a[aria-current="page"]') ||
      group?.querySelector<HTMLElement>("a");
    if (!target) return;
    const frame = tree.getBoundingClientRect(),
      row = target.getBoundingClientRect();
    if (row.bottom > frame.bottom)
      tree.scrollTop += row.bottom - frame.bottom + 12;
    else if (row.top < frame.top) tree.scrollTop += row.top - frame.top - 12;
  }, [opened, active, pathname, navigationQuery, expanded, query]);
  function entry(item: Routine, context?: string) {
    const selected = routineActive(item, pathname, params);
    const Icon = icons[item.icon as keyof typeof icons] || Package;
    return (
      <Link
        key={item.href}
        className={`workspace-routine${selected ? " is-active" : ""}`}
        href={
          selected && commercialModule(item.href)
            ? commercialModuleLink(item.href, params)
            : routineHref(item, params)
        }
        aria-current={selected ? "page" : undefined}
        aria-label={`Rotina ${item.code}: ${item.label}`}
        title={`Rotina ${item.code} · ${item.label}`}
        prefetch={false}
        onClick={() => {
          setOpened(
            modules.find((module) =>
              module.items.some((routine) => routine.code === item.code),
            )?.id || active,
          );
          close();
        }}
      >
        <Icon size={16} strokeWidth={1.7} />
        <span>
          <strong className="workspace-routine-label">
            <span>{item.label}</span>
            <span className="workspace-routine-code">{item.code}</span>
          </strong>
          {context && <small>{context}</small>}
          {item.planned && (
            <small className="workspace-planned">Em breve</small>
          )}
        </span>
        <Pending />
      </Link>
    );
  }
  return (
    <div className={`erp-navigation${expanded ? "" : " is-compact"}`}>
      <Link className="erp-wordmark" href="/gestor/" onClick={close}>
        <span className="erp-monogram">
          P<span>p</span>
        </span>
        <span>
          PITTER PAN<small>GESTÃO COMERCIAL</small>
        </span>
      </Link>
      <div className="workspace-routine-search">
        <Search size={15} />
        <input
          aria-label="Buscar rotina na gestão"
          placeholder="Buscar rotina ou código…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results?.length === 1) {
              e.preventDefault();
              setOpened(
                modules.find((module) =>
                  module.items.some((item) => item.code === results[0].code),
                )?.id || active,
              );
              router.push(routineHref(results[0], params));
              close();
            }
          }}
        />
        {query && (
          <button
            aria-label="Limpar busca de rotinas"
            type="button"
            onClick={() => setQuery("")}
          >
            <X size={14} />
          </button>
        )}
      </div>
      <nav
        ref={navigation}
        id="workspace-routines"
        className="erp-routine-tree"
        aria-label="Áreas da gestão"
      >
        {results ? (
          <>
            <p className="erp-nav-caption" role="status">
              {results.length} rotinas encontradas
            </p>
            {results.map((item) => entry(item, item.module))}
          </>
        ) : (
          modules.map((module, moduleIndex) => {
            const Icon = icons[module.icon as keyof typeof icons] || Boxes;
            const sections = [
              ...new Set(module.items.map((item) => item.section)),
            ];
            return (
              <Fragment key={module.id}>
                {(moduleIndex === 0 ||
                  modules[moduleIndex - 1].group !== module.group) && (
                  <p className="erp-module-separator">
                    <span>{module.group}</span>
                  </p>
                )}
                <section
                  className="erp-nav-section"
                  data-module={module.id}
                  data-active={active === module.id}
                >
                  <button
                    className="erp-nav-group"
                    type="button"
                    aria-label={module.label}
                    onClick={() => {
                      setOpened((current) =>
                        expanded && current === module.id ? "" : module.id,
                      );
                      if (!expanded) expand();
                    }}
                    aria-expanded={opened === module.id}
                    aria-controls={`erp-nav-${module.id}`}
                    title={module.title}
                  >
                    <span className="erp-nav-icon">
                      <Icon size={18} strokeWidth={1.7} />
                    </span>
                    <span className="erp-nav-title">{module.label}</span>
                    <ChevronDown size={13} />
                  </button>
                  <div
                    className="erp-nav-routines"
                    id={`erp-nav-${module.id}`}
                    hidden={opened !== module.id}
                  >
                    {sections.map((section) => (
                      <div key={section}>
                        {sections.length > 1 && (
                          <p className="erp-nav-subheading">{section}</p>
                        )}
                        {module.items
                          .filter((item) => item.section === section)
                          .map((item) => entry(item))}
                      </div>
                    ))}
                  </div>
                </section>
              </Fragment>
            );
          })
        )}
      </nav>
      <div className="erp-navigation-footer">{footer}</div>
    </div>
  );
}
