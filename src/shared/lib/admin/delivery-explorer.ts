import type { readDestinations } from "../../server/sales/destinations";
export type DeliveryCity = Awaited<
  ReturnType<typeof readDestinations>
>["cities"][number];
export type DeliveryMetric = "orders" | "units";
export const deliveryCityKey = (city: DeliveryCity) =>
  JSON.stringify([city.country, city.state, city.city]);
export function deliveryCityGroups(
  cities: DeliveryCity[],
  project: (latitude: number, longitude: number) => { x: number; y: number },
  size = 48,
) {
  const groups = new Map<string, DeliveryCity[]>();
  for (const city of cities) {
    if (
      !city.location ||
      !Number.isFinite(city.location.latitude) ||
      !Number.isFinite(city.location.longitude)
    )
      continue;
    const point = project(city.location.latitude, city.location.longitude);
    const key = `${Math.floor(point.x / size)}:${Math.floor(point.y / size)}`;
    const group = groups.get(key) || [];
    group.push(city);
    groups.set(key, group);
  }
  return [...groups.values()];
}
export function filterDeliveryCities(
  cities: DeliveryCity[],
  query: string,
  metric: DeliveryMetric,
) {
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR");
  const search = normalize(query.trim());
  return cities
    .filter((city) =>
      normalize(
        [city.city, city.state, city.country].filter(Boolean).join(" "),
      ).includes(search),
    )
    .sort(
      (a, b) =>
        b[metric] - a[metric] ||
        (a.city || "").localeCompare(b.city || "", "pt-BR"),
    );
}
