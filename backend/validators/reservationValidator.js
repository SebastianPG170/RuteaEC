// Validacion en BACK-END de una reserva (la demanda que usa el core).
// Funcion pura: no toca la base de datos, asi se puede probar sola.
const { toId } = require('./experienceValidator');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const FECHA_MINIMA = '2020-01-01';

function isRealDate(text) {
  if (!DATE_REGEX.test(text)) return false;
  const d = new Date(`${text}T00:00:00Z`);
  // Si el dia no existe (por ejemplo 2026-02-31) JavaScript lo corre al mes siguiente y ya no coincide.
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text;
}

// today se puede pasar para probar; por defecto es hoy.
function validateReservation(input = {}, today = new Date()) {
  const errors = {};
  const experienceId = toId(input.experienceId);
  const peopleText = String(input.people ?? '').trim();
  const visitDate = String(input.visitDate ?? '').trim();

  if (!experienceId) errors.experienceId = 'Elige una experiencia.';

  let people = null;
  if (!/^\d+$/.test(peopleText)) {
    errors.people = 'Las personas deben ser un número entero.';
  } else {
    people = Number(peopleText);
    if (people < 1 || people > 50) errors.people = 'Las personas deben ir de 1 a 50.';
  }

  const limite = new Date(today.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (!isRealDate(visitDate)) {
    errors.visitDate = 'Escribe una fecha válida (año-mes-día).';
  } else if (visitDate < FECHA_MINIMA || visitDate > limite) {
    errors.visitDate = 'La fecha debe estar entre 2020 y un año desde hoy.';
  }

  return {
    errors,
    ok: Object.keys(errors).length === 0,
    values: { experienceId, people, visitDate },
  };
}

module.exports = { validateReservation, isRealDate };
