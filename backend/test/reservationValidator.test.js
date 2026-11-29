const test = require('node:test');
const assert = require('node:assert');
const { validateReservation } = require('../validators/reservationValidator');

const hoy = new Date('2026-11-26T12:00:00Z');
const base = { experienceId: '3', people: '4', visitDate: '2026-11-20' };

test('acepta una reserva valida', () => {
  const r = validateReservation(base, hoy);
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.values, { experienceId: 3, people: 4, visitDate: '2026-11-20' });
});

test('exige una experiencia', () => {
  for (const experienceId of ['', 'abc', '0', '-2']) {
    assert.ok(validateReservation({ ...base, experienceId }, hoy).errors.experienceId, experienceId);
  }
});

test('rechaza personas fuera de 1 a 50 o no enteras', () => {
  for (const people of ['0', '51', '-1', '2.5', 'x', '']) {
    assert.ok(validateReservation({ ...base, people }, hoy).errors.people, people);
  }
  assert.strictEqual(validateReservation({ ...base, people: '50' }, hoy).ok, true);
});

test('rechaza fechas inexistentes o con formato raro', () => {
  for (const visitDate of ['2026-02-31', '20/11/2026', '2026-13-01', 'hoy', '']) {
    assert.ok(validateReservation({ ...base, visitDate }, hoy).errors.visitDate, visitDate);
  }
});

test('la fecha debe estar entre 2020 y un año desde hoy', () => {
  assert.ok(validateReservation({ ...base, visitDate: '2019-12-31' }, hoy).errors.visitDate);
  assert.ok(validateReservation({ ...base, visitDate: '2027-12-01' }, hoy).errors.visitDate);
  assert.strictEqual(validateReservation({ ...base, visitDate: '2027-11-26' }, hoy).ok, true);
});

test('no se rompe sin datos', () => {
  const r = validateReservation();
  assert.strictEqual(r.ok, false);
  assert.ok(r.errors.experienceId && r.errors.people && r.errors.visitDate);
});
