import { test } from "node:test";
import assert from "node:assert/strict";
import {
  deliveryCityGroups,
  deliveryCityKey,
  filterDeliveryCities,
  type DeliveryCity,
} from "../src/shared/lib/admin/delivery-explorer.ts";
const city = (
  name: string,
  orders: number,
  units: number,
  latitude: number | null,
  state = "SC",
): DeliveryCity => ({
  city: name,
  country: "BR",
  pickup: false,
  state,
  orders,
  units,
  location: latitude === null ? null : { latitude, longitude: -48.8 },
});
const cities = [
  city("Joinville", 12, 18, -26.3),
  city("São José", 3, 20, -27.5),
  city("Sem localização", 2, 4, null),
  city("São José", 1, 2, -23.2, "SP"),
];
test("busca do explorador encontra cidades sem acento, UF e ordena pelo indicador selecionado sem alterar os dados", () => {
  assert.deepEqual(
    filterDeliveryCities(cities, "sao jose", "orders").map((row) => row.orders),
    [3, 1],
  );
  assert.deepEqual(
    filterDeliveryCities(cities, "SP", "units").map((row) => row.state),
    ["SP"],
  );
  assert.equal(filterDeliveryCities(cities, "", "units")[0].city, "São José");
  assert.equal(cities[0].city, "Joinville");
  assert.notEqual(deliveryCityKey(cities[1]), deliveryCityKey(cities[3]));
  assert.equal(filterDeliveryCities(cities, "não existe", "orders").length, 0);
});
test("agrupamentos preservam quantidades localizadas e se separam ao ampliar sem inventar coordenadas", () => {
  const close = deliveryCityGroups(cities, () => ({ x: 10, y: 10 }));
  assert.equal(close.length, 1);
  assert.equal(close[0].length, 3);
  assert.equal(
    close[0].reduce((sum, row) => sum + row.orders, 0),
    16,
  );
  const zoomed = deliveryCityGroups(cities, (lat) => ({ x: 0, y: lat * 100 }));
  assert.equal(zoomed.length, 3);
  assert.equal(
    zoomed.flat().reduce((sum, row) => sum + row.units, 0),
    40,
  );
  assert.equal(deliveryCityGroups([], () => ({ x: 0, y: 0 })).length, 0);
});
