const test = require('node:test');
const assert = require('node:assert');
const { variacion, porcentajeDe, lecturaBrecha, participaciones } = require('../lib/calculos');

test('variacion: sube, baja e igual', () => {
  assert.deepStrictEqual(variacion(12, 10), { cambio: 2, porcentaje: 20, estado: 'sube' });
  assert.deepStrictEqual(variacion(5, 10), { cambio: -5, porcentaje: -50, estado: 'baja' });
  assert.deepStrictEqual(variacion(7, 7), { cambio: 0, porcentaje: 0, estado: 'igual' });
});

test('variacion: no divide entre cero', () => {
  assert.deepStrictEqual(variacion(8, 0), { cambio: 8, porcentaje: null, estado: 'nueva' });
  assert.deepStrictEqual(variacion(0, 0), { cambio: 0, porcentaje: null, estado: 'sin' });
  assert.deepStrictEqual(variacion(0, 4), { cambio: -4, porcentaje: -100, estado: 'baja' });
});

test('porcentajeDe: un decimal y total cero', () => {
  assert.strictEqual(porcentajeDe(1, 3), 33.3);
  assert.strictEqual(porcentajeDe(5, 0), 0);
});

test('lecturaBrecha: margen de 5 puntos', () => {
  assert.strictEqual(lecturaBrecha(12), 'falta');
  assert.strictEqual(lecturaBrecha(5), 'equilibrada');
  assert.strictEqual(lecturaBrecha(-5), 'equilibrada');
  assert.strictEqual(lecturaBrecha(-5.1), 'sobra');
});

test('participaciones: reparte oferta y demanda', () => {
  const r = participaciones([
    { region: 'Costa', experiencias: 2, visitantes: 38 },
    { region: 'Sierra', experiencias: 4, visitantes: 54 },
    { region: 'Amazonia', experiencias: 2, visitantes: 18 },
  ]);
  assert.deepStrictEqual(r.map((x) => x.ofertaPct), [25, 50, 25]);
  assert.deepStrictEqual(r.map((x) => x.demandaPct), [34.5, 49.1, 16.4]);
  assert.deepStrictEqual(r.map((x) => x.brecha), [9.5, -0.9, -8.6]);
  assert.deepStrictEqual(r.map((x) => x.lectura), ['falta', 'equilibrada', 'sobra']);
});

test('participaciones: sin reservas ni experiencias no falla', () => {
  const r = participaciones([{ region: 'Costa', experiencias: 0, visitantes: 0 }]);
  assert.strictEqual(r[0].ofertaPct, 0);
  assert.strictEqual(r[0].lectura, 'equilibrada');
});
