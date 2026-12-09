import test from "node:test";
import assert from "node:assert/strict";
import {
  circularChartData,
  sessionProgress,
} from "../src/shared/lib/admin/circular-chart.ts";
const items = (values: (number | null)[]) =>
  values.map((value, i) => ({ label: `Grupo ${i + 1}`, value }));
test("roscas agrupam a cauda sem perder valores, índices ou alterar a base", () => {
  const input = items([80, 60, 40, 30, 20, 10, 8, 2]);
  const model = circularChartData(input, undefined, 6);
  assert.equal(model.state, "ready");
  assert.equal(model.total, 250);
  assert.equal(model.slices.length, 6);
  assert.equal(
    model.slices.reduce((sum, slice) => sum + slice.value, 0),
    250,
  );
  assert.deepEqual(
    model.slices.flatMap((slice) => slice.indices).sort((a, b) => a - b),
    [0, 1, 2, 3, 4, 5, 6, 7],
  );
  assert.equal(model.slices.at(-1)?.value, 20);
  assert.deepEqual(
    input.map((item) => item.value),
    [80, 60, 40, 30, 20, 10, 8, 2],
  );
});
test("base explícita inclui parcela não detalhada sem normalizar as fatias para 100%", () => {
  const model = circularChartData(items([30, 20]), 100);
  assert.equal(model.total, 100);
  assert.equal(model.slices.at(-1)?.label, "Não detalhado");
  assert.equal(model.slices.at(-1)?.value, 50);
  assert.equal((100 * model.slices[0].value) / model.total!, 30);
});
test("dados negativos, ausentes ou soma incompatível não desenham distribuição", () => {
  for (const [values, base] of [
    [[10, -2], undefined],
    [[10, null], undefined],
    [[30, 80], 100],
    [[10, 0], 0],
    [[1e-10], 1e-12],
  ] as const) {
    const model = circularChartData(items([...values]), base);
    assert.equal(model.state, "unavailable");
    assert.deepEqual(model.slices, []);
  }
  assert.equal(circularChartData(items([10, null])).total, null);
});
test("zero é uma base conhecida sem fatias ou percentuais artificiais", () => {
  const model = circularChartData(items([0, 0]));
  assert.equal(model.state, "zero");
  assert.equal(model.total, 0);
  assert.deepEqual(model.slices, []);
});
test("bases não finitas não chegam à leitura central dos círculos", () => {
  assert.equal(circularChartData(items([1]), Infinity).total, null);
  assert.equal(circularChartData(items([1]), NaN).total, null);
  assert.equal(circularChartData(items([1e308, 1e308])).total, null);
});
test("tolerância numérica aceita arredondamento binário e preserva parcelas pequenas", () => {
  assert.equal(circularChartData(items([0.1, 0.2]), 0.3).state, "ready");
  const model = circularChartData(items([1e-12]), 2e-12);
  assert.equal(model.slices.length, 2);
  assert.equal(model.slices.at(-1)?.value, 1e-12);
});
test("conversão usa a base de sessões e não soma etapas sobrepostas", () => {
  assert.deepEqual(sessionProgress([1000, 300, 100, 20]), [100, 30, 10, 2]);
  assert.deepEqual(sessionProgress([1000, null, 100, 20]), [100, null, 10, 2]);
  assert.deepEqual(sessionProgress([100, 20, 40, 1]), [100, 20, 40, 1]);
  assert.deepEqual(sessionProgress([100, null, 110, 1]), [100, null, null, 1]);
  assert.deepEqual(sessionProgress([100, -2, 20, 1]), [100, null, 20, 1]);
  for (const values of [
    [0, 0, 0, 0],
    [null, 20, 10, 1],
    [Infinity, 20, 10, 1],
  ])
    assert.deepEqual(sessionProgress(values), [null, null, null, null]);
});
