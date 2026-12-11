const test = require('node:test');
const assert = require('node:assert');
const { mejorCombinacion, armarPlanes, centavos } = require('../lib/plan');
const { validatePlan } = require('../validators/planValidator');

// Los precios llegan como texto desde la base, igual que aqui
const exp = (id, name, city, region, category, duration_minutes, price) => ({ id, name, city, region, category, duration_minutes, price, active: true });

const MINDO = [
  exp(1, 'Taller de chocolate', 'Mindo', 'Sierra', 'Chocolate', 90, '15.00'),
  exp(2, 'Tour del cacao', 'Mindo', 'Sierra', 'Chocolate', 90, '15.00'),
];
const TENA = [
  exp(3, 'Cacao amazónico', 'Tena', 'Amazonía', 'Chocolate', 90, '18.00'),
  exp(4, 'Rafting en el Pastaza', 'Tena', 'Amazonía', 'Aventura', 240, '35.00'),
];
const GUAYAQUIL = [exp(5, 'Cevichería del puerto', 'Guayaquil', 'Costa', 'Gastronomía', 60, '10.00')];

test('centavos: evita errores de decimales', () => {
  assert.strictEqual(centavos('15.00'), 1500);
  assert.strictEqual(centavos('0.10') + centavos('0.20'), 30);
});

test('mejorCombinacion: llena el tiempo con las dos de Mindo', () => {
  const r = mejorCombinacion(MINDO, 240);
  assert.strictEqual(r.minutos, 180);
  assert.strictEqual(r.experiencias.length, 2);
  assert.strictEqual(r.costoCentavos, 3000);
});

test('mejorCombinacion: elige la combinacion que mas minutos llena (no la primera que cabe)', () => {
  // En 240 min, el rafting (240) llena mas que el cacao (90)
  const r = mejorCombinacion(TENA, 240);
  assert.deepStrictEqual(r.experiencias.map((e) => e.name), ['Rafting en el Pastaza']);
  assert.strictEqual(r.minutos, 240);
});

test('mejorCombinacion: si nada cabe devuelve un plan vacio', () => {
  const r = mejorCombinacion(TENA, 60);
  assert.deepStrictEqual(r, { experiencias: [], minutos: 0, costoCentavos: 0 });
});

test('mejorCombinacion: empate en minutos -> gana la mas barata', () => {
  const dos = [
    exp(1, 'Cara', 'X', 'Costa', 'A', 60, '30.00'),
    exp(2, 'Barata', 'X', 'Costa', 'A', 60, '10.00'),
  ];
  const r = mejorCombinacion(dos, 60);
  assert.deepStrictEqual(r.experiencias.map((e) => e.name), ['Barata']);
});

test('mejorCombinacion: el presupuesto es del grupo y deja fuera lo que no alcanza', () => {
  // Rafting cuesta 35 por persona: con 2 personas son 70. Con 60 de tope no entra.
  const sin = mejorCombinacion(TENA, 240, 2, null);
  assert.strictEqual(sin.minutos, 240);
  const con = mejorCombinacion(TENA, 240, 2, 6000);
  assert.deepStrictEqual(con.experiencias.map((e) => e.name), ['Cacao amazónico']);
});

test('armarPlanes: ordena por aprovechamiento y luego por costo', () => {
  const planes = armarPlanes([...MINDO, ...TENA, ...GUAYAQUIL], { minutos: 240, personas: 2 });
  // Tena (rafting 240 = 100%), Mindo (180 = 75%), Guayaquil (60 = 25%)
  assert.deepStrictEqual(planes.map((p) => p.city), ['Tena', 'Mindo', 'Guayaquil']);
  assert.deepStrictEqual(planes.map((p) => p.aprovechamiento), [100, 75, 25]);
  const mindo = planes[1];
  assert.strictEqual(mindo.minutosLibres, 60);
  assert.strictEqual(mindo.costoPorPersona, 30);
  assert.strictEqual(mindo.costoTotal, 60);
});

test('armarPlanes: una ciudad donde nada cabe no aparece', () => {
  const planes = armarPlanes([...TENA, ...GUAYAQUIL], { minutos: 60, personas: 1 });
  assert.deepStrictEqual(planes.map((p) => p.city), ['Guayaquil']);
});

test('validatePlan: acepta horas con coma y convierte a minutos', () => {
  const r = validatePlan({ horas: '2,5', people: '2', categorias: ['Chocolate', 'Chocolate'], presupuesto: '' });
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.values, { minutos: 150, people: 2, categorias: ['Chocolate'], presupuesto: null });
});

test('validatePlan: rechaza horas, personas y presupuesto invalidos', () => {
  const r = validatePlan({ horas: 'abc', people: '0', presupuesto: '-5' });
  assert.strictEqual(r.ok, false);
  assert.deepStrictEqual(Object.keys(r.errors).sort(), ['horas', 'people', 'presupuesto']);
  assert.strictEqual(validatePlan({ horas: '25', people: '1' }).errors.horas, 'El tiempo debe ir de 15 minutos a 24 horas.');
  assert.strictEqual(validatePlan({ horas: '0.1', people: '1' }).ok, false);
});

test('validatePlan: categorias debe ser una lista', () => {
  assert.ok(validatePlan({ horas: '2', people: '1', categorias: 'Chocolate' }).errors.categorias);
});
