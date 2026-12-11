// Validacion en BACK-END de lo que pide el turista al armar su plan.
// Funcion pura: no toca la base de datos, asi se puede probar sola.

const MIN_MINUTOS = 15;
const MAX_MINUTOS = 24 * 60;

// Acepta "4", "4.5" y tambien "4,5" (asi se escribe en Ecuador). Devuelve NaN si no es un numero valido.
function toNumber(value) {
  const texto = String(value ?? '').trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(texto) ? Number(texto) : NaN;
}

function validatePlan(input = {}) {
  const errors = {};

  // Horas disponibles -> se guardan en minutos, que es lo que usan las experiencias
  const horas = toNumber(input.horas);
  let minutos = null;
  if (Number.isNaN(horas)) {
    errors.horas = 'Escribe las horas disponibles (por ejemplo 4 o 2.5).';
  } else {
    minutos = Math.round(horas * 60);
    if (minutos < MIN_MINUTOS || minutos > MAX_MINUTOS) errors.horas = 'El tiempo debe ir de 15 minutos a 24 horas.';
  }

  const peopleText = String(input.people ?? '').trim();
  let people = null;
  if (!/^\d+$/.test(peopleText)) {
    errors.people = 'Las personas deben ser un número entero.';
  } else {
    people = Number(peopleText);
    if (people < 1 || people > 50) errors.people = 'Las personas deben ir de 1 a 50.';
  }

  // Categorias: lista de nombres. Vacia = cualquier categoria.
  let categorias = [];
  if (input.categorias !== undefined && input.categorias !== null) {
    if (!Array.isArray(input.categorias) || input.categorias.length > 20) {
      errors.categorias = 'Las categorías no son válidas.';
    } else {
      categorias = [...new Set(input.categorias.map((c) => String(c ?? '').trim()).filter(Boolean))];
      if (categorias.some((c) => c.length > 40)) errors.categorias = 'Las categorías no son válidas.';
    }
  }

  // Presupuesto total del grupo: opcional. Vacio = sin tope.
  let presupuesto = null;
  const presupuestoTexto = String(input.presupuesto ?? '').trim();
  if (presupuestoTexto !== '') {
    const valor = toNumber(presupuestoTexto);
    if (Number.isNaN(valor) || valor <= 0 || valor > 100000) {
      errors.presupuesto = 'El presupuesto debe ser un valor mayor que 0 (o déjalo vacío).';
    } else {
      presupuesto = Math.round(valor * 100) / 100;
    }
  }

  return {
    errors,
    ok: Object.keys(errors).length === 0,
    values: { minutos, people, categorias, presupuesto },
  };
}

module.exports = { validatePlan };
