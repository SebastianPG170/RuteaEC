// Arma los dos rankings de experiencias para un rango de fechas.
// Funcion PURA: recibe una fila por experiencia (ya sumada por la base) y devuelve datos listos.
//   - Mas ocupadas: las que reunieron mas PERSONAS.
//   - Mas provecho: las que dieron mas HORAS DE EXPERIENCIA = personas x duracion.
//     Una experiencia de 4 h con 5 personas (20 h) rinde mas que una de 1 h con 8 personas (8 h).

const LIMITE = 5;

function porNombre(a, b) {
  return a.name.localeCompare(b.name);
}

function armarRankings(filas, limite = LIMITE) {
  // Solo cuentan las experiencias que si tuvieron reservas en el rango
  const conReservas = filas
    .filter((f) => f.personas > 0)
    .map((f) => {
      const minutos = f.personas * f.duration_minutes;
      return {
        id: f.id,
        name: f.name,
        city: f.city,
        region: f.region,
        category: f.category,
        duration_minutes: f.duration_minutes,
        personas: f.personas,
        reservas: f.reservas,
        minutos,
        horas: Math.round((minutos / 60) * 10) / 10, // un decimal: 7.5
      };
    });

  // [...lista].sort ordena una copia. Empate -> por nombre, para que el orden sea siempre el mismo.
  const masOcupadas = [...conReservas].sort((a, b) => b.personas - a.personas || porNombre(a, b)).slice(0, limite);
  const masProvecho = [...conReservas].sort((a, b) => b.minutos - a.minutos || porNombre(a, b)).slice(0, limite);

  return {
    totales: {
      reservas: conReservas.reduce((s, f) => s + f.reservas, 0),
      personas: conReservas.reduce((s, f) => s + f.personas, 0),
    },
    masOcupadas,
    masProvecho,
  };
}

module.exports = { armarRankings, LIMITE };
