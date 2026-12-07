"use client";
import { useEffect, useRef, useState } from "react";
import {
  LocateFixed,
  Maximize2,
  Minimize2,
  Plus,
  Minus,
  RotateCcw,
} from "lucide-react";
import type { Map as LeafletMap } from "leaflet";
import {
  deliveryCityGroups,
  deliveryCityKey,
  type DeliveryCity,
  type DeliveryMetric,
} from "../../lib/admin/delivery-explorer";
import { worldDeliveries } from "../../lib/admin/world-deliveries";
import {
  countryGeometry,
  containsLocation,
} from "../../lib/admin/delivery-map-geometry";
import PitterSpinner from "./PitterSpinner";
import "leaflet/dist/leaflet.css";
export default function DeliveryMapCompatibility({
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
  const host = useRef<HTMLDivElement>(null),
    mapRef = useRef<LeafletMap | null>(null),
    update = useRef(() => {}),
    fit = useRef(() => {});
  const [ready, setReady] = useState(false),
    [warning, setWarning] = useState(false),
    [failed, setFailed] = useState(false),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    let cancelled = false,
      cleanup = () => {};
    setReady(false);
    setWarning(false);
    setFailed(false);
    void import("leaflet")
      .then((module) => {
        if (cancelled || !host.current) return;
        const L = module.default || module;
        const reduced = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        const map = L.map(host.current, {
          zoomControl: false,
          zoomAnimation: false,
          fadeAnimation: false,
          markerZoomAnimation: false,
          scrollWheelZoom: false,
          minZoom: 2,
          maxZoom: 16,
          zoomSnap: 0.25,
          worldCopyJump: false,
        });
        mapRef.current = map;
        const geometry = worldDeliveries([]).countries.map((item) => ({
          ...item,
          ...countryGeometry(item.path),
        }));
        // Standard browser caching, visible attribution and only the visible viewport; no prefetch/offline downloads.
        const tiles = L.tileLayer(
          "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
          {
            maxZoom: 19,
            keepBuffer: 0,
            updateWhenIdle: true,
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            className: "delivery-compatibility-tiles",
          },
        ).addTo(map);
        tiles.on("tileerror", () => {
          if (!cancelled) setWarning(true);
        });
        const markers = L.layerGroup().addTo(map);
        L.control
          .scale({ imperial: false, maxWidth: 85, position: "bottomleft" })
          .addTo(map);
        const reset = () => {
          const points = latest.current.cities.filter((city) => city.location),
            region = geometry.find(
              (item) => item.code === latest.current.country,
            );
          if (points.length)
            map.fitBounds(
              L.latLngBounds(
                points.map((city) => [
                  city.location!.latitude,
                  city.location!.longitude,
                ]),
              ),
              { padding: [65, 65], maxZoom: 7, animate: !reduced },
            );
          else if (region)
            map.fitBounds(region.bounds, {
              padding: [40, 40],
              maxZoom: 6,
              animate: !reduced,
            });
          else
            map.fitBounds(
              [
                [-34, -74],
                [6, -34],
              ],
              { padding: [35, 35], animate: !reduced },
            );
        };
        fit.current = reset;
        function draw() {
          markers.clearLayers();
          const current = latest.current;
          for (const group of deliveryCityGroups(
            current.cities,
            (lat, lng) => map.project([lat, lng], map.getZoom()),
            62,
          )) {
            const lat =
                group.reduce((sum, city) => sum + city.location!.latitude, 0) /
                group.length,
              lng =
                group.reduce((sum, city) => sum + city.location!.longitude, 0) /
                group.length;
            const value = group.reduce(
                (sum, city) => sum + city[current.metric],
                0,
              ),
              selected = group.some(
                (city) => deliveryCityKey(city) === current.selectedCity,
              );
            const element = document.createElement("div"),
              count = document.createElement("span");
            count.className = "delivery-vector-marker-count";
            count.textContent = value.toLocaleString("pt-BR");
            element.append(count);
            if (group.length === 1 && (map.getZoom() >= 7 || selected)) {
              const label = document.createElement("span");
              label.className = "delivery-vector-marker-label";
              label.textContent = group[0].city || "Cidade não informada";
              element.append(label);
            }
            const label = `${group.length === 1 ? [group[0].city, group[0].state].filter(Boolean).join(" · ") : `${group.length} cidades próximas`}: ${value.toLocaleString("pt-BR")} ${current.metric === "orders" ? "pedidos" : "unidades"}`;
            const marker = L.marker([lat, lng], {
              keyboard: true,
              title: label,
              alt: label,
              icon: L.divIcon({
                html: element,
                className: `delivery-vector-marker${group.length > 1 ? " is-cluster" : ""}${selected ? " is-selected" : ""}`,
                iconSize: [40, 40],
                iconAnchor: [20, 20],
              }),
            }).addTo(markers);
            marker.getElement()?.setAttribute("aria-label", label);
            const tip = document.createElement("div");
            tip.textContent = label;
            marker.bindTooltip(tip, {
              direction: "top",
              offset: [0, -22],
              className: "delivery-compatibility-tooltip",
            });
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
                    padding: [80, 80],
                    maxZoom: Math.min(15, map.getZoom() + 2),
                    animate: !reduced,
                  },
                );
              else latest.current.onCitySelect?.(group[0]);
            });
          }
        }
        map.on("click", (event) => {
          if (latest.current.busy) return;
          const codes = new Set(
            latest.current.cities.map((city) => city.country),
          );
          const region = geometry.find(
            (item) =>
              item.code &&
              item.code !== latest.current.country &&
              codes.has(item.code) &&
              containsLocation(item.rings, event.latlng.lng, event.latlng.lat),
          );
          if (region?.code) latest.current.onCountryChange(region.code);
        });
        let previousCountry = latest.current.country,
          previousSelected = "",
          previousCities = latest.current.cities;
        update.current = () => {
          if (
            previousCountry !== latest.current.country ||
            (!previousCities.length && latest.current.cities.length)
          )
            reset();
          previousCountry = latest.current.country;
          previousCities = latest.current.cities;
          if (previousSelected !== latest.current.selectedCity) {
            previousSelected = latest.current.selectedCity;
            const city = latest.current.cities.find(
              (city) => deliveryCityKey(city) === previousSelected,
            );
            if (city?.location)
              map.setView(
                [city.location.latitude, city.location.longitude],
                Math.max(map.getZoom(), 9),
                { animate: !reduced },
              );
          }
          draw();
        };
        map.on("moveend zoomend", draw);
        reset();
        draw();
        setReady(true);
        const resize = new ResizeObserver(() =>
          map.invalidateSize({ animate: false }),
        );
        resize.observe(host.current);
        cleanup = () => {
          resize.disconnect();
          map.remove();
          mapRef.current = null;
          update.current = () => {};
          fit.current = () => {};
        };
      })
      .catch((error) => {
        console.error("Falha no mapa de compatibilidade", error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [revision]);
  useEffect(() => {
    update.current();
  }, [cities, country, selectedCity, metric, busy]);
  return (
    <div className="delivery-explorer-stage delivery-compatibility-map">
      <div
        ref={host}
        className="delivery-explorer-canvas"
        role="region"
        aria-label="Mapa interativo de entregas com ruas e localidades. Modo de compatibilidade gráfica."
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
            <div className="delivery-map-recovery">
              <strong>Não foi possível abrir o mapa</strong>
              <p>A lista de destinos continua disponível.</p>
              <button
                type="button"
                onClick={() => setRevision((value) => value + 1)}
              >
                <RotateCcw size={15} /> Tentar novamente
              </button>
            </div>
          ) : (
            <PitterSpinner label="Preparando mapa compatível…" />
          )}
        </div>
      )}
      {warning && (
        <div className="delivery-vector-warning" role="status">
          Parte da base cartográfica não carregou.{" "}
          <button
            type="button"
            onClick={() => setRevision((value) => value + 1)}
          >
            Recarregar mapa
          </button>
        </div>
      )}
      {ready && busy && (
        <div className="delivery-explorer-updating" role="status">
          Atualizando destinos…
        </div>
      )}
      {ready && !busy && !cities.some((city) => city.location) && (
        <div className="delivery-explorer-map-empty" role="status">
          Nenhum destino localizado nesta seleção.
        </div>
      )}
      <div className="delivery-explorer-map-caption">
        <i />
        {metric === "orders" ? "Pedidos" : "Unidades"} por destino{" "}
        <span>·</span> Localização municipal aproximada
      </div>
    </div>
  );
}
