"use client";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  LocateFixed,
  Maximize2,
  Minimize2,
  Plus,
  Minus,
  RotateCcw,
  AlertCircle,
} from "lucide-react";
import type { Map as VectorMap, Marker } from "maplibre-gl";
import { worldDeliveries } from "../../lib/admin/world-deliveries";
import { countryGeometry } from "../../lib/admin/delivery-map-geometry";
import {
  deliveryCityGroups,
  deliveryCityKey,
  type DeliveryCity,
  type DeliveryMetric,
} from "../../lib/admin/delivery-explorer";
import PitterSpinner from "./PitterSpinner";
import "maplibre-gl/dist/maplibre-gl.css";
import maplibrePackage from "maplibre-gl/package.json";
const CompatibilityMap = lazy(() => import("./DeliveryMapCompatibility"));
const BASEMAP = "https://tiles.openfreemap.org/styles/positron";
const number = (value: number) => value.toLocaleString("pt-BR");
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
  const container = useRef<HTMLDivElement>(null),
    mapRef = useRef<VectorMap | null>(null);
  const update = useRef(() => {}),
    fit = useRef(() => {});
  const [compatible, setCompatible] = useState(false);
  const [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false),
    [mapWarning, setMapWarning] = useState(false),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    if (compatible) return;
    let cancelled = false,
      cleanup = () => {};
    setReady(false);
    setFailed(false);
    setMapWarning(false);
    void import("maplibre-gl")
      .then((module) => {
        if (cancelled || !container.current) return;
        const GL = module;
        GL.setWorkerUrl(
          `/vendor/maplibre/${maplibrePackage.version}/maplibre-gl-worker.mjs`,
        );
        const reducedMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        const map = new GL.Map({
          container: container.current,
          style: BASEMAP,
          center: [-51, -15],
          zoom: 3,
          minZoom: 1,
          maxZoom: 16,
          maxPitch: 0,
          dragRotate: false,
          pitchWithRotate: false,
          renderWorldCopies: false,
          attributionControl: false,
          cooperativeGestures: true,
          locale: {
            "CooperativeGesturesHandler.WindowsHelpText":
              "Use Ctrl + rolagem para ampliar o mapa",
            "CooperativeGesturesHandler.MacHelpText":
              "Use ⌘ + rolagem para ampliar o mapa",
            "CooperativeGesturesHandler.MobileHelpText":
              "Use dois dedos para mover o mapa",
          },
        });
        mapRef.current = map;
        map.addControl(
          new GL.AttributionControl({ compact: true }),
          "bottom-right",
        );
        map.addControl(
          new GL.ScaleControl({ maxWidth: 85, unit: "metric" }),
          "bottom-left",
        );
        let markers: Marker[] = [],
          popups: import("maplibre-gl").Popup[] = [],
          loaded = false,
          warningTimer: ReturnType<typeof setTimeout> | undefined;
        const geometry = worldDeliveries([]).countries.map((item) => ({
          ...item,
          ...countryGeometry(item.path),
        }));
        const removeMarkers = () => {
          for (const popup of popups) popup.remove();
          popups = [];
          for (const marker of markers) marker.remove();
          markers = [];
        };
        const reset = () => {
          const current = latest.current,
            selected = geometry.find((item) => item.code === current.country);
          const located = current.cities.filter((city) => city.location);
          if (located.length) {
            const bounds = new GL.LngLatBounds();
            for (const city of located)
              bounds.extend([
                city.location!.longitude,
                city.location!.latitude,
              ]);
            map.fitBounds(bounds, {
              padding: 70,
              maxZoom: 7,
              duration: reducedMotion ? 0 : 650,
            });
          } else if (selected)
            map.fitBounds(
              [
                [selected.bounds[0][1], selected.bounds[0][0]],
                [selected.bounds[1][1], selected.bounds[1][0]],
              ],
              { padding: 45, maxZoom: 6, duration: reducedMotion ? 0 : 650 },
            );
          else
            map.fitBounds(
              [
                [-74, -34],
                [-34, 6],
              ],
              { padding: 35, duration: reducedMotion ? 0 : 650 },
            );
        };
        fit.current = reset;
        function drawMarkers() {
          removeMarkers();
          const current = latest.current;
          const groups = deliveryCityGroups(
            current.cities,
            (latitude, longitude) => map.project([longitude, latitude]),
            62,
          );
          for (const group of groups) {
            const latitude =
              group.reduce((sum, city) => sum + city.location!.latitude, 0) /
              group.length;
            const longitude =
              group.reduce((sum, city) => sum + city.location!.longitude, 0) /
              group.length;
            const selected = group.some(
              (city) => deliveryCityKey(city) === current.selectedCity,
            );
            const value = group.reduce(
              (sum, city) => sum + city[current.metric],
              0,
            );
            const label =
              group.length === 1
                ? [group[0].city, group[0].state].filter(Boolean).join(" · ")
                : `${group.length} cidades próximas`;
            const element = document.createElement("button");
            element.type = "button";
            element.className = `delivery-vector-marker${group.length > 1 ? " is-cluster" : ""}${selected ? " is-selected" : ""}`;
            element.setAttribute(
              "aria-label",
              `${label}: ${number(value)} ${current.metric === "orders" ? "pedidos" : "unidades"}`,
            );
            element.setAttribute("aria-pressed", String(selected));
            element.disabled = current.busy;
            const count = document.createElement("span");
            count.className = "delivery-vector-marker-count";
            count.textContent = number(value);
            element.append(count);
            if (group.length === 1 && (map.getZoom() >= 7 || selected)) {
              const name = document.createElement("span");
              name.className = "delivery-vector-marker-label";
              name.textContent = group[0].city || "Cidade não informada";
              element.append(name);
            }
            const tooltip = document.createElement("div");
            const title = document.createElement("strong"),
              totals = document.createElement("span");
            title.textContent = label;
            totals.textContent = `${number(group.reduce((sum, city) => sum + city.orders, 0))} pedidos · ${number(group.reduce((sum, city) => sum + city.units, 0))} unidades`;
            tooltip.append(title, totals);
            const popup = new GL.Popup({
              closeButton: false,
              closeOnClick: false,
              offset: 26,
              className: "delivery-vector-tooltip",
              focusAfterOpen: false,
            })
              .setLngLat([longitude, latitude])
              .setDOMContent(tooltip);
            element.addEventListener("mouseenter", () => popup.addTo(map));
            element.addEventListener("mouseleave", () => popup.remove());
            element.addEventListener("focus", () => {
              if (element.matches(":focus-visible")) popup.addTo(map);
            });
            element.addEventListener("blur", () => popup.remove());
            element.addEventListener("click", (event) => {
              event.stopPropagation();
              popup.remove();
              if (latest.current.busy) return;
              if (group.length > 1) {
                const bounds = new GL.LngLatBounds();
                for (const city of group)
                  bounds.extend([
                    city.location!.longitude,
                    city.location!.latitude,
                  ]);
                map.fitBounds(bounds, {
                  padding: 90,
                  maxZoom: Math.min(15, map.getZoom() + 2.5),
                  duration: reducedMotion ? 0 : 650,
                });
              } else latest.current.onCitySelect?.(group[0]);
            });
            const marker = new GL.Marker({ element, anchor: "center" })
              .setLngLat([longitude, latitude])
              .addTo(map);
            popups.push(popup);
            markers.push(marker);
          }
        }
        let previousCountry = latest.current.country,
          previousSelected = "",
          previousCities = latest.current.cities;
        const updateCountry = () => {
          if (!map.getLayer("delivery-country-selection")) return;
          map.setFilter("delivery-country-selection", [
            "==",
            ["get", "code"],
            latest.current.country,
          ]);
          map.setFilter("delivery-country-hit", [
            "in",
            ["get", "code"],
            [
              "literal",
              [
                ...new Set(
                  latest.current.cities
                    .map((city) => city.country)
                    .filter(Boolean),
                ),
              ],
            ],
          ]);
        };
        update.current = () => {
          if (!loaded) return;
          updateCountry();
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
              map.easeTo({
                center: [city.location.longitude, city.location.latitude],
                zoom: Math.max(map.getZoom(), 9),
                duration: reducedMotion ? 0 : 700,
              });
          }
          drawMarkers();
        };
        const onLoad = () => {
          if (cancelled) return;
          loaded = true;
          for (const layer of map.getStyle().layers || []) {
            if (layer.type === "background")
              map.setPaintProperty(layer.id, "background-color", "#f6f8fa");
            if (layer.type === "fill" && /water/.test(layer.id))
              map.setPaintProperty(layer.id, "fill-color", "#dceaf3");
            if (
              layer.type === "fill" &&
              /park|landcover|landuse/.test(layer.id)
            )
              map.setPaintProperty(layer.id, "fill-color", "#eef2f4");
            if (layer.type === "fill" && /building/.test(layer.id))
              map.setPaintProperty(layer.id, "fill-color", "#e3e9ee");
          }
          map.addSource("delivery-countries", {
            type: "geojson",
            data: {
              type: "FeatureCollection",
              features: geometry
                .filter((item) => item.code)
                .map((item) => ({
                  type: "Feature",
                  properties: { code: item.code },
                  geometry: {
                    type: "MultiPolygon",
                    coordinates: item.rings.map((ring) => [
                      ring.length ? [...ring, ring[0]] : [],
                    ]),
                  },
                })),
            },
          });
          map.addLayer({
            id: "delivery-country-hit",
            type: "fill",
            source: "delivery-countries",
            paint: { "fill-color": "#023661", "fill-opacity": 0 },
          });
          map.addLayer({
            id: "delivery-country-selection",
            type: "line",
            source: "delivery-countries",
            paint: {
              "line-color": "#7c9fba",
              "line-width": 1,
              "line-opacity": 0.45,
            },
          });
          updateCountry();
          map.on("click", "delivery-country-hit", (event) => {
            const code = event.features?.[0]?.properties?.code;
            if (
              typeof code === "string" &&
              !latest.current.busy &&
              code !== latest.current.country
            )
              latest.current.onCountryChange(code);
          });
          reset();
          drawMarkers();
          setReady(true);
        };
        map.on("load", onLoad);
        map.on("moveend", drawMarkers);
        map.on("error", () => {
          if (cancelled) return;
          if (loaded) {
            setMapWarning(true);
            return;
          }
          if (!warningTimer)
            warningTimer = setTimeout(() => {
              if (!cancelled && !loaded) setFailed(true);
            }, 12000);
        });
        const loadingTimeout = setTimeout(() => {
          if (!cancelled && !loaded) setFailed(true);
        }, 20000);
        const resize = new ResizeObserver(() => map.resize());
        resize.observe(container.current);
        cleanup = () => {
          clearTimeout(loadingTimeout);
          clearTimeout(warningTimer);
          resize.disconnect();
          removeMarkers();
          map.remove();
          mapRef.current = null;
          fit.current = () => {};
          update.current = () => {};
        };
      })
      .catch((error) => {
        if (!cancelled) {
          if (error instanceof Error && error.name === "GPUInitializationError")
            setCompatible(true);
          else {
            console.error("Falha ao preparar o mapa vetorial", error);
            setFailed(true);
          }
        }
      });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [revision, compatible]);
  useEffect(() => {
    update.current();
  }, [cities, country, selectedCity, metric, busy]);
  if (compatible)
    return (
      <Suspense
        fallback={
          <div className="delivery-explorer-stage">
            <div className="delivery-explorer-overlay">
              <PitterSpinner label="Preparando mapa compatível…" />
            </div>
          </div>
        }
      >
        <CompatibilityMap
          cities={cities}
          country={country}
          onCountryChange={onCountryChange}
          busy={busy}
          selectedCity={selectedCity}
          onCitySelect={onCitySelect}
          metric={metric}
          expanded={expanded}
          onExpandedChange={onExpandedChange}
        />
      </Suspense>
    );
  return (
    <div className="delivery-explorer-stage">
      <div
        ref={container}
        className="delivery-explorer-canvas"
        role="region"
        aria-label="Mapa interativo de entregas com ruas e localidades. Selecione um destino na lista ou nos pontos do mapa."
      />
      <div
        className="delivery-explorer-map-controls"
        aria-label="Controles do mapa"
      >
        <button
          type="button"
          disabled={!ready}
          aria-label="Ampliar mapa"
          title="Ampliar"
          onClick={() => mapRef.current?.zoomIn()}
        >
          <Plus size={18} />
        </button>
        <button
          type="button"
          disabled={!ready}
          aria-label="Reduzir mapa"
          title="Reduzir"
          onClick={() => mapRef.current?.zoomOut()}
        >
          <Minus size={18} />
        </button>
        <span />
        <button
          type="button"
          disabled={!ready}
          aria-label="Enquadrar todos os destinos"
          title="Enquadrar destinos"
          onClick={() => fit.current()}
        >
          <LocateFixed size={18} />
        </button>
        <button
          type="button"
          disabled={!ready}
          aria-label={expanded ? "Recolher mapa" : "Expandir mapa"}
          title={expanded ? "Recolher" : "Expandir"}
          aria-pressed={expanded}
          onClick={() => onExpandedChange?.(!expanded)}
        >
          {expanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </div>
      {!ready && !failed && (
        <div className="delivery-explorer-overlay">
          <PitterSpinner label="Carregando mapa detalhado…" />
        </div>
      )}
      {failed && !ready && (
        <div className="delivery-explorer-overlay">
          <div className="delivery-map-recovery">
            <AlertCircle size={26} />
            <strong>Não foi possível carregar o mapa</strong>
            <p>
              A lista de destinos continua disponível. Verifique sua conexão e
              tente novamente.
            </p>
            <button
              type="button"
              onClick={() => setRevision((value) => value + 1)}
            >
              <RotateCcw size={15} /> Tentar novamente
            </button>
          </div>
        </div>
      )}
      {ready && mapWarning && (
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
