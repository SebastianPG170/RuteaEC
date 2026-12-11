const test = require('node:test');
const assert = require('node:assert');
const { requireAdmin, requireTurista } = require('../middleware/auth');

// Simula la respuesta de Express: guarda el codigo y el cuerpo, y avisa si se llamo next()
function correr(middleware, session) {
  let codigo = null;
  let cuerpo = null;
  let paso = false;
  const res = { status(c) { codigo = c; return this; }, json(b) { cuerpo = b; return this; } };
  middleware({ session }, res, () => { paso = true; });
  return { codigo, cuerpo, paso };
}

test('sin sesion: 401 en rutas de admin y de turista', () => {
  assert.equal(correr(requireAdmin, {}).codigo, 401);
  assert.equal(correr(requireTurista, {}).codigo, 401);
});

test('admin entra a rutas de admin', () => {
  assert.equal(correr(requireAdmin, { adminId: 1, role: 'admin' }).paso, true);
});

test('turista NO entra a rutas de admin: 403', () => {
  const r = correr(requireAdmin, { adminId: 2, role: 'turista' });
  assert.equal(r.paso, false);
  assert.equal(r.codigo, 403);
});

test('turista entra a rutas de turista, admin no', () => {
  assert.equal(correr(requireTurista, { adminId: 2, role: 'turista' }).paso, true);
  assert.equal(correr(requireTurista, { adminId: 1, role: 'admin' }).codigo, 403);
});
