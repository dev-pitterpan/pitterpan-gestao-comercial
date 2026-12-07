"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Globe2,
  MapPin,
  Search,
  X,
} from "lucide-react";
import DeliveryMap from "./DeliveryMap";
import TablePagination from "./TablePagination";
import {
  worldDeliveries,
  deliveryCountryName,
  countryFlag,
} from "../../lib/admin/world-deliveries";
import {
  deliveryCityKey,
  filterDeliveryCities,
  type DeliveryCity,
  type DeliveryMetric,
} from "../../lib/admin/delivery-explorer";
import "./delivery-explorer.css";
const number = (value: number) => value.toLocaleString("pt-BR");
export default function DeliveryMapView({
  cities,
  country,
  onCountryChange,
  available,
  busy,
}: {
  cities: DeliveryCity[];
  country: string;
  onCountryChange: (country: string) => void;
  available: boolean;
  busy: boolean;
}) {
  const panel = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!expanded) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current
      ?.querySelector<HTMLButtonElement>('button[aria-label="Recolher mapa"]')
      ?.focus();
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setExpanded(false);
      }
      if (event.key === "Tab" && panel.current) {
        const controls = [
          ...panel.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled),a[href],input:not(:disabled),[tabindex="0"]',
          ),
        ].filter((element) => element.getClientRects().length);
        const first = controls[0],
          last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("keydown", close);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [expanded]);
  const [metric, setMetric] = useState<DeliveryMetric>("orders"),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState(""),
    [page, setPage] = useState(1);
  const data = useMemo(() => worldDeliveries(cities), [cities]);
  const filtered = useMemo(
    () => filterDeliveryCities(cities, query, metric),
    [cities, query, metric],
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 6)),
    currentPage = Math.min(page, pages);
  const city = cities.find((item) => deliveryCityKey(item) === selected);
  const located = cities.filter((item) => item.location),
    locatedOrders = located.reduce((sum, item) => sum + item.orders, 0);
  const missingOrders = cities
    .filter((item) => !item.location)
    .reduce((sum, item) => sum + item.orders, 0);
  const total = cities.reduce((sum, item) => sum + item[metric], 0);
  useEffect(() => {
    setSelected("");
    setQuery("");
    setPage(1);
  }, [country]);
  function selectCity(item: DeliveryCity) {
    const key = deliveryCityKey(item);
    setSelected(key);
    const inFiltered = filtered.findIndex(
      (city) => deliveryCityKey(city) === key,
    );
    if (inFiltered >= 0) setPage(Math.floor(inFiltered / 6) + 1);
    else {
      setQuery("");
      setPage(
        Math.floor(
          filterDeliveryCities(cities, "", metric).findIndex(
            (city) => deliveryCityKey(city) === key,
          ) / 6,
        ) + 1,
      );
    }
  }
  return (
    <section
      ref={panel}
      role={expanded ? "dialog" : undefined}
      aria-modal={expanded || undefined}
      className={`delivery-explorer${expanded ? " is-expanded" : ""}`}
      aria-label="Explorador de entregas"
      aria-busy={busy}
    >
      <header className="delivery-explorer-heading">
        <div>
          <span className="delivery-explorer-eyebrow">VISÃO GEOGRÁFICA</span>
          <h2>Distribuição das entregas</h2>
          <p>Uma visão dos destinos, do Brasil até cada cidade.</p>
        </div>
        <div
          className="delivery-explorer-switch"
          role="group"
          aria-label="Indicador do mapa"
        >
          <button
            type="button"
            aria-pressed={metric === "orders"}
            onClick={() => {
              setMetric("orders");
              setPage(1);
            }}
          >
            Pedidos
          </button>
          <button
            type="button"
            aria-pressed={metric === "units"}
            onClick={() => {
              setMetric("units");
              setPage(1);
            }}
          >
            Unidades
          </button>
        </div>
      </header>
      <div className="delivery-explorer-location-bar">
        <div className="delivery-explorer-breadcrumb">
          <Globe2 size={16} />
          {country ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => onCountryChange("")}
              >
                <ArrowLeft size={14} /> Todos os países
              </button>
              <span>/</span>
              <strong>
                {countryFlag(country)} {deliveryCountryName(country)}
              </strong>
            </>
          ) : (
            <strong>Todos os destinos</strong>
          )}
        </div>
        <span className="delivery-explorer-status">
          <i />
          {busy
            ? "Atualizando"
            : available
              ? `${number(located.length)} cidades no mapa`
              : "Dados indisponíveis"}
        </span>
      </div>
      <div className="delivery-explorer-body">
        <div className="delivery-explorer-map-area">
          <DeliveryMap
            cities={cities}
            country={country}
            busy={busy}
            metric={metric}
            selectedCity={selected}
            expanded={expanded}
            onExpandedChange={setExpanded}
            onCitySelect={selectCity}
            onCountryChange={onCountryChange}
          />
          {city && (
            <div className="delivery-explorer-selection" aria-live="polite">
              <div className="delivery-explorer-selection-icon">
                <MapPin size={20} />
              </div>
              <div>
                <span>DESTINO SELECIONADO</span>
                <h3>{city.city || "Cidade não informada"}</h3>
                <p>
                  {[city.state, deliveryCountryName(city.country)]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <dl>
                <div>
                  <dt>Pedidos</dt>
                  <dd>{number(city.orders)}</dd>
                </div>
                <div>
                  <dt>Unidades</dt>
                  <dd>{number(city.units)}</dd>
                </div>
              </dl>
              <button
                type="button"
                aria-label="Fechar detalhes do destino"
                onClick={() => setSelected("")}
              >
                <X size={16} />
              </button>
              {!city.location && (
                <small>
                  Este destino ainda não possui coordenadas municipais.
                </small>
              )}
            </div>
          )}
          {!country && data.ranking.length > 0 && (
            <div
              className="delivery-explorer-countries"
              aria-label="Explorar país"
            >
              {data.ranking.slice(0, 5).map((item) => (
                <button
                  type="button"
                  key={item.code}
                  disabled={busy}
                  onClick={() => onCountryChange(item.code)}
                >
                  <span>
                    {countryFlag(item.code)} {item.name}
                  </span>
                  <b>{number(item[metric])}</b>
                  <ArrowUpRight size={13} />
                </button>
              ))}
            </div>
          )}
        </div>
        <aside
          className="delivery-explorer-destinations"
          aria-label="Cidades de destino"
        >
          <header>
            <div>
              <h3>Destinos</h3>
              <p>{number(filtered.length)} cidades na seleção</p>
            </div>
            <span>
              <MapPin size={16} />
            </span>
          </header>
          <label className="delivery-explorer-search">
            <Search size={16} />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Encontrar cidade ou UF"
              aria-label="Encontrar cidade na lista do mapa"
              maxLength={150}
            />
          </label>
          <div className="delivery-explorer-list-head">
            <span>Cidade</span>
            <span>{metric === "orders" ? "Pedidos" : "Unidades"}</span>
          </div>
          <ol className="delivery-explorer-city-list">
            {filtered
              .slice((currentPage - 1) * 6, currentPage * 6)
              .map((item, index) => {
                const active = selected === deliveryCityKey(item),
                  share = total ? (item[metric] / total) * 100 : 0;
                return (
                  <li key={deliveryCityKey(item)}>
                    <button
                      type="button"
                      disabled={busy}
                      aria-pressed={active}
                      onClick={() => selectCity(item)}
                    >
                      <span className="delivery-explorer-city-index">
                        {active ? (
                          <Check size={13} />
                        ) : (
                          String((currentPage - 1) * 6 + index + 1).padStart(
                            2,
                            "0",
                          )
                        )}
                      </span>
                      <span className="delivery-explorer-city-info">
                        <strong>{item.city || "Cidade não informada"}</strong>
                        <small>
                          {[item.state, deliveryCountryName(item.country)]
                            .filter(Boolean)
                            .join(" · ")}
                          {!item.location ? " · Sem coordenadas" : ""}
                        </small>
                        <i>
                          <b
                            style={{
                              width: `${Math.max(0, Math.min(100, share))}%`,
                            }}
                          />
                        </i>
                      </span>
                      <span className="delivery-explorer-city-value">
                        <b>{number(item[metric])}</b>
                        <small>
                          {share.toLocaleString("pt-BR", {
                            maximumFractionDigits: 1,
                          })}
                          %
                        </small>
                      </span>
                    </button>
                  </li>
                );
              })}
          </ol>
          {!filtered.length && (
            <div className="delivery-explorer-list-empty">
              <MapPin size={24} />
              <strong>
                {busy
                  ? "Consultando destinos…"
                  : query
                    ? "Nenhuma cidade encontrada"
                    : available
                      ? "Nenhuma entrega neste período"
                      : "Destinos indisponíveis"}
              </strong>
              <p>
                {query
                  ? "Tente outro nome ou UF."
                  : "Ajuste o período ou os filtros para consultar outros destinos."}
              </p>
            </div>
          )}
          {pages > 1 && (
            <TablePagination
              compact
              label="Páginas dos destinos do mapa"
              page={currentPage}
              pages={pages}
              onPageChange={setPage}
              busy={busy}
            />
          )}
        </aside>
      </div>
      <footer className="delivery-explorer-footer">
        <span>
          <MapPin size={14} />
          {number(locatedOrders)} pedidos localizados
          {missingOrders > 0
            ? ` · ${number(missingOrders)} sem coordenadas`
            : ""}
        </span>
        <span>
          Localização aproximada por cidade. Retiradas não entram no mapa.
        </span>
      </footer>
    </section>
  );
}
