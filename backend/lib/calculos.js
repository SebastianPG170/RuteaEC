// Calculos del core que no necesitan la base de datos.
// Son funciones puras (mismos datos de entrada, misma salida), por eso se pueden probar facil.

// Compara las personas de los ultimos 30 dias contra las de los 30 dias anteriores.
function variacion(ultimos, anteriores) {
  if (ultimos === 0 && anteriores === 0) return { cambio: 0, porcentaje: null, estado: 'sin' };
  // Antes no habia nada, asi que no se puede sacar porcentaje (seria dividir entre 0)
  if (anteriores === 0) return { cambio: ultimos, porcentaje: null, estado: 'nueva' };
  const cambio = ultimos - anteriores;
  const porcentaje = Math.round((cambio / anteriores) * 100);
  const estado = cambio > 0 ? 'sube' : cambio < 0 ? 'baja' : 'igual';
  return { cambio, porcentaje, estado };
}

// Porcentaje con un decimal. Si el total es 0 devuelve 0 en vez de dividir entre cero.
function porcentajeDe(valor, total) {
  return total === 0 ? 0 : Math.round((valor / total) * 1000) / 10;
}

// Si la demanda supera a la oferta por mas de este margen (en puntos), falta oferta.
const MARGEN = 5;

function lecturaBrecha(brecha) {
  if (brecha > MARGEN) return 'falta';
  if (brecha < -MARGEN) return 'sobra';
  return 'equilibrada';
}

// A cada fila ({ experiencias, visitantes }) le agrega que parte de la oferta total y de la
// demanda total le toca, y la diferencia entre las dos (brecha).
function participaciones(filas) {
  const totalOferta = filas.reduce((suma, f) => suma + f.experiencias, 0);
  const totalDemanda = filas.reduce((suma, f) => suma + f.visitantes, 0);
  return filas.map((f) => {
    const ofertaPct = porcentajeDe(f.experiencias, totalOferta);
    const demandaPct = porcentajeDe(f.visitantes, totalDemanda);
    const brecha = Math.round((demandaPct - ofertaPct) * 10) / 10;
    return { ...f, ofertaPct, demandaPct, brecha, lectura: lecturaBrecha(brecha) };
  });
}

module.exports = { variacion, porcentajeDe, lecturaBrecha, participaciones, MARGEN };
