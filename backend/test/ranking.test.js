const test = require('node:test');
const assert = require('node:assert');
const { armarRankings } = require('../lib/ranking');
const { validateRango, diasEntre } = require('../validators/rangoValidator');

const fila = (id, name, duration_minutes, personas, reservas = 1) => ({
  id, name, city: 'X', region: 'Costa', category: 'A', duration_minutes, personas, reservas,
});

test('armarRankings: ocupacion y provecho dan ordenes distintos', () => {
  const r = armarRankings([
    fila(1, 'Cevicheria', 60, 8),   // 8 personas, 8 h
    fila(2, 'Rafting', 240, 5),     // 5 personas, 20 h
    fila(3, 'Museo', 90, 6),        // 6 personas, 9 h
  ]);
  assert.deepStrictEqual(r.masOcupadas.map((e) => e.name), ['Cevicheria', 'Museo', 'Rafting']);
  assert.deepStrictEqual(r.masProvecho.map((e) => e.name), ['Rafting', 'Museo', 'Cevicheria']);
  assert.deepStrictEqual(r.masProvecho.map((e) => e.horas), [20, 9, 8]);
});

test('armarRankings: ignora experiencias sin reservas y suma los totales', () => {
  const r = armarRankings([fila(1, 'A', 60, 4, 2), fila(2, 'B', 60, 0, 0), fila(3, 'C', 30, 3, 1)]);
  assert.deepStrictEqual(r.masOcupadas.map((e) => e.name), ['A', 'C']);
  assert.deepStrictEqual(r.totales, { reservas: 3, personas: 7 });
});

test('armarRankings: empate -> orden alfabetico, y solo 5 por lista', () => {
  const filas = ['F', 'E', 'D', 'C', 'B', 'A'].map((n, i) => fila(i + 1, n, 60, 2));
  const r = armarRankings(filas);
  assert.deepStrictEqual(r.masOcupadas.map((e) => e.name), ['A', 'B', 'C', 'D', 'E']);
});

test('armarRankings: horas con un decimal', () => {
  assert.strictEqual(armarRankings([fila(1, 'A', 90, 5)]).masProvecho[0].horas, 7.5);
});

test('armarRankings: sin datos devuelve listas vacias', () => {
  assert.deepStrictEqual(armarRankings([]), { totales: { reservas: 0, personas: 0 }, masOcupadas: [], masProvecho: [] });
});

const HOY = new Date('2026-12-10T12:00:00Z');

test('validateRango: rango valido', () => {
  const r = validateRango({ desde: '2026-11-01', hasta: '2026-11-30' }, HOY);
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.values, { desde: '2026-11-01', hasta: '2026-11-30' });
});

test('validateRango: un solo dia es valido (inclusive)', () => {
  assert.strictEqual(validateRango({ desde: '2026-11-05', hasta: '2026-11-05' }, HOY).ok, true);
  assert.strictEqual(diasEntre('2026-11-05', '2026-11-05'), 1);
});

test('validateRango: rechaza fechas faltantes, falsas y al reves', () => {
  assert.deepStrictEqual(Object.keys(validateRango({}, HOY).errors).sort(), ['desde', 'hasta']);
  assert.ok(validateRango({ desde: '2026-02-31', hasta: '2026-03-05' }, HOY).errors.desde);
  const alReves = validateRango({ desde: '2026-12-01', hasta: '2026-11-01' }, HOY);
  assert.strictEqual(alReves.errors.hasta, 'La fecha final no puede ser antes de la inicial.');
});

test('validateRango: maximo un anio', () => {
  assert.strictEqual(validateRango({ desde: '2025-12-10', hasta: '2026-12-10' }, HOY).ok, true);   // 366 dias
  assert.ok(validateRango({ desde: '2025-12-09', hasta: '2026-12-10' }, HOY).errors.hasta);        // 367 dias
});
