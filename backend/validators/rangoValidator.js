// Validacion en BACK-END de un rango de fechas (desde - hasta, ambas inclusive).
// Funcion pura: no toca la base de datos, asi se puede probar sola.
const { isRealDate } = require('./reservationValidator');

const FECHA_MINIMA = '2020-01-01';
const MAX_DIAS = 366; // un anio, para que la consulta no sea enorme

function diasEntre(desde, hasta) {
  return Math.round((new Date(`${hasta}T00:00:00Z`) - new Date(`${desde}T00:00:00Z`)) / 86400000) + 1;
}

// today se puede pasar para probar; por defecto es hoy.
function validateRango(input = {}, today = new Date()) {
  const errors = {};
  const desde = String(input.desde ?? '').trim();
  const hasta = String(input.hasta ?? '').trim();
  const limite = new Date(today.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  if (!isRealDate(desde)) errors.desde = 'Escribe una fecha de inicio válida (año-mes-día).';
  else if (desde < FECHA_MINIMA || desde > limite) errors.desde = 'La fecha debe estar entre 2020 y un año desde hoy.';

  if (!isRealDate(hasta)) errors.hasta = 'Escribe una fecha final válida (año-mes-día).';
  else if (hasta < FECHA_MINIMA || hasta > limite) errors.hasta = 'La fecha debe estar entre 2020 y un año desde hoy.';

  // Solo se comparan entre si cuando las dos son validas
  if (!errors.desde && !errors.hasta) {
    if (desde > hasta) errors.hasta = 'La fecha final no puede ser antes de la inicial.';
    else if (diasEntre(desde, hasta) > MAX_DIAS) errors.hasta = 'El rango puede abarcar como máximo un año.';
  }

  return { errors, ok: Object.keys(errors).length === 0, values: { desde, hasta } };
}

module.exports = { validateRango, diasEntre, MAX_DIAS };
