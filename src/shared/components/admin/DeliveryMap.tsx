"use client";
import { useEffect, useRef, useState } from "react";
import { LocateFixed, Maximize2, Minimize2, Plus, Minus } from "lucide-react";
import type { Map as LeafletMap } from "leaflet";
import { worldDeliveries } from "../../lib/admin/world-deliveries";
import { countryGeometry } from "../../lib/admin/delivery-map-geometry";
import {
  deliveryCityGroups,
  deliveryCityKey,
  type DeliveryCity,
  type DeliveryMetric,
} from "../../lib/admin/delivery-explorer";
import PitterSpinner from "./PitterSpinner";
export default function DeliveryMap({
  cities,
  country,
  onCountryChange,
  busy,
  selectedCity = "",
  onCitySelect,
  metric = "orders",
  expanded = false,
  onExpandedChange,
}: {
  cities: DeliveryCity[];
  country: string;
  onCountryChange: (code: string) => void;
  busy: boolean;
  selectedCity?: string;
  onCitySelect?: (city: DeliveryCity) => void;
  metric?: DeliveryMetric;
  expanded?: boolean;
  onExpandedChange?: (value: boolean) => void;
}) {
  const latest = useRef({
    cities,
    country,
    onCountryChange,
    busy,
    selectedCity,
    onCitySelect,
    metric,
  });
  latest.current = {
    cities,
    country,
    onCountryChange,
    busy,
    selectedCity,
    onCitySelect,
    metric,
  };
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null),
    update = useRef(() => {}),
    fit = useRef(() => {});
  const [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false,
      cleanup = () => {};
    void import("leaflet")
      .then((module) => {
        const L = module.default || module;
        if (cancelled || !host.current) return;
        const map = L.map(host.current, {
          zoomControl: false,
          scrollWheelZoom: false,
          minZoom: 1,
          maxZoom: 10,
          zoomSnap: 0.25,
          attributionControl: true,
          worldCopyJump: false,
          maxBounds: [
            [-85, -180],
            [85, 180],
          ],
          maxBoundsViscosity: 0.9,
        });
        mapRef.current = map;
        map.attributionControl.addAttribution(
          "Cartografia: Natural Earth · Localização aproximada por cidade",
        );
        const geometry = worldDeliveries([]).countries.map((item) => ({
          ...item,
          ...countryGeometry(item.path),
        }));
        const land = L.layerGroup().addTo(map),
          markers = L.layerGroup().addTo(map);
        const reset = () => {
          const current = latest.current;
          const selected = geometry.find(
            (item) => item.code === current.country,
          );
          if (selected)
            map.fitBounds(selected.bounds, {
              padding: [45, 45],
              maxZoom: 6,
              animate: false,
            });
          else if (current.cities.some((city) => city.location)) {
            const points = current.cities
              .filter((city) => city.location)
              .map(
                (city) =>
                  [city.location!.latitude, city.location!.longitude] as [
                    number,
                    number,
                  ],
              );
            map.fitBounds(L.latLngBounds(points), {
              padding: [65, 65],
              maxZoom: 5,
              animate: false,
            });
          } else
            map.fitBounds(
              [
                [-55, -170],
                [75, 170],
              ],
              { padding: [12, 12], animate: false },
            );
        };
        fit.current = reset;
        function drawLand() {
          land.clearLayers();
          const current = latest.current,
            totals = worldDeliveries(current.cities);
          geometry.forEach((item, index) => {
            const total = totals.countries[index][current.metric];
            const selected = item.code === current.country;
            const polygon = L.polygon(
              item.rings.map((ring) =>
                ring.map(([lng, lat]) => [lat, lng] as [number, number]),
              ),
              {
                color: selected ? "#023661" : "#b9cbd9",
                weight: selected ? 1.5 : 0.7,
                fillColor: selected
                  ? "#c7dcec"
                  : total > 0
                    ? "#d9e7f2"
                    : "#f1f5f8",
                fillOpacity: 1,
                interactive: !!item.code && total > 0,
              },
            ).addTo(land);
            if (total > 0 && item.code) {
              const label = document.createElement("span");
              label.textContent = `${item.name}: ${total.toLocaleString("pt-BR")} ${current.metric === "orders" ? "pedidos" : "unidades"}`;
              polygon.bindTooltip(label, {
                sticky: true,
                className: "delivery-explorer-tooltip",
              });
              polygon.on("click", () => {
                if (!latest.current.busy)
                  latest.current.onCountryChange(item.code!);
              });
            }
          });
        }
        function drawPoints() {
          markers.clearLayers();
          const current = latest.current;
          const groups = deliveryCityGroups(current.cities, (lat, lng) =>
            map.project([lat, lng], map.getZoom()),
          );
          for (const group of groups) {
            const lat =
                group.reduce((n, c) => n + c.location!.latitude, 0) /
                group.length,
              lng =
                group.reduce((n, c) => n + c.location!.longitude, 0) /
                group.length;
            const value = group.reduce((n, c) => n + c[current.metric], 0);
            const isSelected = group.some(
              (city) => deliveryCityKey(city) === current.selectedCity,
            );
            const label = `${group.length === 1 ? group[0].city || "Cidade não informada" : `${group.length} cidades`}: ${value.toLocaleString("pt-BR")} ${current.metric === "orders" ? "pedidos" : "unidades"}`;
            const marker = L.marker([lat, lng], {
              keyboard: true,
              title: label,
              alt: label,
              riseOnHover: true,
              icon: L.divIcon({
                className: `delivery-explorer-marker${isSelected ? " is-selected" : ""}${group.length > 1 ? " is-cluster" : ""}`,
                html: `<span>${value.toLocaleString("pt-BR")}</span>`,
                iconSize: [42, 42],
                iconAnchor: [21, 21],
              }),
            }).addTo(markers);
            const detail = document.createElement("div");
            const heading = document.createElement("strong"),
              count = document.createElement("span");
            heading.textContent =
              group.length === 1
                ? [group[0].city, group[0].state].filter(Boolean).join(" · ")
                : `${group.length} cidades próximas`;
            count.textContent = `${group.reduce((n, c) => n + c.orders, 0).toLocaleString("pt-BR")} pedidos · ${group.reduce((n, c) => n + c.units, 0).toLocaleString("pt-BR")} unidades`;
            detail.append(heading, count);
            marker.bindTooltip(detail, {
              direction: "top",
              offset: [0, -20],
              className: "delivery-explorer-tooltip",
            });
            if (group.length === 1 && map.getZoom() >= 6) {
              const cityLabel = document.createElement("span");
              cityLabel.textContent = group[0].city || "Cidade não informada";
              L.tooltip({
                permanent: true,
                direction: "right",
                offset: [19, -3],
                className: "delivery-explorer-city-label",
                interactive: false,
              })
                .setLatLng([lat, lng])
                .setContent(cityLabel)
                .addTo(markers);
            }
            marker.getElement()?.setAttribute("aria-label", label);
            marker.on("click", () => {
              if (latest.current.busy) return;
              if (group.length > 1)
                map.fitBounds(
                  L.latLngBounds(
                    group.map((city) => [
                      city.location!.latitude,
                      city.location!.longitude,
                    ]),
                  ),
                  {
                    padding: [65, 65],
                    maxZoom: Math.min(10, map.getZoom() + 2),
                  },
                );
              else latest.current.onCitySelect?.(group[0]);
            });
          }
        }
        let previousCountry = latest.current.country,
          previousSelected = "",
          previousCities = latest.current.cities;
        update.current = () => {
          drawLand();
          if (!previousCities.length && latest.current.cities.length) reset();
          previousCities = latest.current.cities;
          if (previousCountry !== latest.current.country) {
            previousCountry = latest.current.country;
            reset();
          }
          if (previousSelected !== latest.current.selectedCity) {
            previousSelected = latest.current.selectedCity;
            const city = latest.current.cities.find(
              (city) => deliveryCityKey(city) === previousSelected,
            );
            if (city?.location)
              map.setView(
                [city.location.latitude, city.location.longitude],
                Math.max(map.getZoom(), 6),
                { animate: false },
              );
          }
          drawPoints();
        };
        map.on("zoomend moveend", drawPoints);
        reset();
        update.current();
        const resize = new ResizeObserver(() =>
          map.invalidateSize({ animate: false }),
        );
        resize.observe(host.current);
        setReady(true);
        cleanup = () => {
          resize.disconnect();
          map.remove();
          mapRef.current = null;
          update.current = () => {};
          fit.current = () => {};
        };
      })
      .catch((error: unknown) => {
        console.error("Falha ao preparar o mapa de entregas", error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);
  useEffect(() => {
    update.current();
  }, [cities, country, selectedCity, metric]);
  return (
    <div className="delivery-explorer-stage">
      <div
        ref={host}
        className="delivery-explorer-canvas"
        role="region"
        aria-label="Mapa de destinos. Arraste para navegar, use os controles para ampliar e clique nos pontos para consultar as cidades."
      />
      <div
        className="delivery-explorer-map-controls"
        aria-label="Controles do mapa"
      >
        <button
          type="button"
          disabled={!ready}
          aria-label="Ampliar mapa"
          onClick={() => mapRef.current?.zoomIn()}
        >
          <Plus size={18} />
        </button>
        <button
          type="button"
          disabled={!ready}
          aria-label="Reduzir mapa"
          onClick={() => mapRef.current?.zoomOut()}
        >
          <Minus size={18} />
        </button>
        <span />
        <button
          type="button"
          disabled={!ready}
          aria-label="Enquadrar todos os destinos"
          onClick={() => fit.current()}
        >
          <LocateFixed size={18} />
        </button>
        <button
          type="button"
          disabled={!ready}
          aria-label={expanded ? "Recolher mapa" : "Expandir mapa"}
          aria-pressed={expanded}
          onClick={() => onExpandedChange?.(!expanded)}
        >
          {expanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </div>
      {!ready && (
        <div className="delivery-explorer-overlay">
          {failed ? (
            <p role="alert">
              Não foi possível abrir o mapa. Consulte os destinos na lista ao
              lado.
            </p>
          ) : (
            <PitterSpinner label="Preparando mapa interativo…" />
          )}
        </div>
      )}
      {ready && !busy && !cities.some((city) => city.location) && (
        <div className="delivery-explorer-map-empty" role="status">
          Nenhum destino localizado nesta seleção.
        </div>
      )}
      {ready && busy && (
        <div className="delivery-explorer-updating" role="status">
          Atualizando destinos…
        </div>
      )}
      <div className="delivery-explorer-map-caption">
        <i /> {metric === "orders" ? "Pedidos" : "Unidades"} por destino{" "}
        <span>·</span> Clique nos pontos para explorar
      </div>
    </div>
  );
}
