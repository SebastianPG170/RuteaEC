// Planificador por tiempo (el core original): dado el tiempo que tiene el turista,
// arma para cada ciudad el plan que mas tiempo llena y ordena las ciudades.
// Son funciones PURAS: reciben datos y devuelven datos, no tocan la base. Asi se prueban solas.
const { porcentajeDe } = require('./calculos');

// Por ciudad se prueban todas las combinaciones (2^n). Con 15 experiencias son 32.768, rapido.
// Si una ciudad tuviera mas, se usan solo las primeras 15 para que nunca se ponga lento.
const MAX_POR_CIUDAD = 15;

// El precio de la base llega como texto ("15.00"). Se trabaja en CENTAVOS (enteros)
// porque sumar decimales en JavaScript da errores (0.1 + 0.2 = 0.30000000000000004).
function centavos(precio) {
  return Math.round(Number(precio) * 100);
}

// Elige, entre las experiencias de UNA ciudad, la combinacion que mas minutos llena
// sin pasarse del tiempo disponible ni del presupuesto.
// Desempate: la mas barata; si siguen iguales, la que tenga mas experiencias.
// presupuestoCentavos es el tope TOTAL del grupo (o null si no puso presupuesto).
function mejorCombinacion(experiencias, minutosDisponibles, personas = 1, presupuestoCentavos = null) {
  const lista = experiencias.slice(0, MAX_POR_CIUDAD);
  let mejor = { indices: [], minutos: 0, costo: 0 };

  // Cada numero de 0 a 2^n - 1 es una combinacion: sus bits dicen que experiencias entran.
  for (let mascara = 1; mascara < 1 << lista.length; mascara++) {
    let minutos = 0;
    let costo = 0;
    const indices = [];
    for (let i = 0; i < lista.length; i++) {
      if (mascara & (1 << i)) {
        minutos += lista[i].duration_minutes;
        costo += centavos(lista[i].price);
        indices.push(i);
      }
    }
    if (minutos > minutosDisponibles) continue;
    if (presupuestoCentavos !== null && costo * personas > presupuestoCentavos) continue;

    const mejora =
      minutos > mejor.minutos ||
      (minutos === mejor.minutos && costo < mejor.costo) ||
      (minutos === mejor.minutos && costo === mejor.costo && indices.length > mejor.indices.length);
    if (mejora) mejor = { indices, minutos, costo };
  }

  return {
    experiencias: mejor.indices.map((i) => lista[i]),
    minutos: mejor.minutos,
    costoCentavos: mejor.costo,
  };
}

// Arma el plan de cada ciudad y las ordena: primero la que mas aprovecha el tiempo,
// y si empatan, la mas barata, y si siguen empatadas, por nombre.
// opciones: { minutos, personas, presupuesto (en dolares, o null) }
function armarPlanes(experiencias, { minutos, personas, presupuesto = null }) {
  const presupuestoCentavos = presupuesto === null ? null : Math.round(presupuesto * 100);

  // Agrupa por ciudad
  const porCiudad = new Map();
  for (const e of experiencias) {
    const clave = `${e.region}|${e.city}`;
    if (!porCiudad.has(clave)) porCiudad.set(clave, { city: e.city, region: e.region, lista: [] });
    porCiudad.get(clave).lista.push(e);
  }

  const planes = [];
  for (const { city, region, lista } of porCiudad.values()) {
    const mejor = mejorCombinacion(lista, minutos, personas, presupuestoCentavos);
    if (mejor.experiencias.length === 0) continue; // nada cabe en esa ciudad
    planes.push({
      city,
      region,
      experiencias: mejor.experiencias.map((e) => ({
        id: e.id,
        name: e.name,
        category: e.category,
        duration_minutes: e.duration_minutes,
        price: centavos(e.price) / 100,
      })),
      minutos: mejor.minutos,
      minutosLibres: minutos - mejor.minutos,
      aprovechamiento: porcentajeDe(mejor.minutos, minutos),
      costoPorPersona: mejor.costoCentavos / 100,
      costoTotal: (mejor.costoCentavos * personas) / 100,
    });
  }

  return planes.sort(
    (a, b) =>
      b.aprovechamiento - a.aprovechamiento ||
      a.costoTotal - b.costoTotal ||
      a.city.localeCompare(b.city)
  );
}

module.exports = { centavos, mejorCombinacion, armarPlanes, MAX_POR_CIUDAD };
