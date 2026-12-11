// Formatos de texto que se repiten en varias pantallas.

// 150 -> "2 h 30 min", 60 -> "1 h", 45 -> "45 min"
export function duracion(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

// "2026-12-10" -> "10 dic 2026". Se lee en UTC para que la zona horaria no corra el dia.
export function fechaCorta(texto) {
  return new Date(`${texto}T00:00:00Z`).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
