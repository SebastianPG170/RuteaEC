const pool = require('./db');
const { variacion, participaciones } = require('../lib/calculos');

// Datos del CORE: compara la OFERTA (experiencias activas) contra la DEMANDA (reservas).
// Primero se suman las personas por experiencia (CTE "demanda") y despues se une,
// para que el promedio de precio no se multiplique por cada reserva.
const coreModel = {
  async comparador() {
    const [ciudades, experiencias] = await Promise.all([
      pool.query(
        `WITH demanda AS (
           SELECT experience_id, SUM(people)::int AS personas
             FROM reservations GROUP BY experience_id
         )
         SELECT c.id, c.name AS city, r.name AS region,
                COUNT(e.id)::int AS experiencias,
                COALESCE(SUM(d.personas), 0)::int AS visitantes,
                ROUND(AVG(e.price / (e.duration_minutes / 60.0)), 2) AS precio_hora,
                ROUND(COALESCE(SUM(d.personas), 0) / NULLIF(COUNT(e.id), 0)::numeric, 2) AS aprovechamiento
           FROM cities c
           JOIN regions r ON r.id = c.region_id
           LEFT JOIN experiences e ON e.city_id = c.id AND e.active
           LEFT JOIN demanda d ON d.experience_id = e.id
          GROUP BY c.id, c.name, r.name
          ORDER BY c.name`
      ),
      pool.query(
        `WITH demanda AS (
           SELECT experience_id, SUM(people)::int AS personas
             FROM reservations GROUP BY experience_id
         )
         SELECT e.id, e.name, c.name AS city, r.name AS region,
                COALESCE(d.personas, 0)::int AS visitantes
           FROM experiences e
           JOIN cities c ON c.id = e.city_id
           JOIN regions r ON r.id = c.region_id
           LEFT JOIN demanda d ON d.experience_id = e.id
          WHERE e.active
          ORDER BY visitantes DESC, e.name`
      ),
    ]);
    const num = (x) => (x === null || x === undefined ? null : Number(x));
    return {
      ciudades: ciudades.rows.map((c) => ({
        id: c.id, city: c.city, region: c.region,
        experiencias: Number(c.experiencias),
        visitantes: Number(c.visitantes),
        precioHora: num(c.precio_hora),
        aprovechamiento: num(c.aprovechamiento),
      })),
      experiencias: experiencias.rows.map((e) => ({
        id: e.id, name: e.name, city: e.city, region: e.region, visitantes: Number(e.visitantes),
      })),
    };
  },
  // Compara las REGIONES: que parte de la oferta tiene cada una y que parte de la demanda recibe
  async regiones() {
    const { rows } = await pool.query(
      `WITH demanda AS (
         SELECT experience_id, SUM(people)::int AS personas
           FROM reservations GROUP BY experience_id
       )
       SELECT r.id, r.name AS region,
              COUNT(DISTINCT c.id)::int AS ciudades,
              COUNT(e.id)::int AS experiencias,
              COALESCE(SUM(d.personas), 0)::int AS visitantes
         FROM regions r
         LEFT JOIN cities c ON c.region_id = r.id
         LEFT JOIN experiences e ON e.city_id = c.id AND e.active
         LEFT JOIN demanda d ON d.experience_id = e.id
        GROUP BY r.id, r.name
        ORDER BY r.id`
    );
    const filas = rows.map((r) => ({
      id: r.id, region: r.region,
      ciudades: Number(r.ciudades),
      experiencias: Number(r.experiencias),
      visitantes: Number(r.visitantes),
    }));
    return { regiones: participaciones(filas) };
  },

  // Compara el TIEMPO: personas de los ultimos 30 dias contra los 30 dias anteriores, por ciudad.
  // Cuenta por fecha de visita y no filtra por "active": una reserva pasada ya ocurrio.
  async tendencia() {
    const { rows } = await pool.query(
      `SELECT c.id, c.name AS city, r.name AS region,
              COALESCE(SUM(rs.people) FILTER (
                WHERE rs.visit_date > CURRENT_DATE - 30 AND rs.visit_date <= CURRENT_DATE
              ), 0)::int AS ultimos,
              COALESCE(SUM(rs.people) FILTER (
                WHERE rs.visit_date > CURRENT_DATE - 60 AND rs.visit_date <= CURRENT_DATE - 30
              ), 0)::int AS anteriores
         FROM cities c
         JOIN regions r ON r.id = c.region_id
         LEFT JOIN experiences e ON e.city_id = c.id
         LEFT JOIN reservations rs ON rs.experience_id = e.id
        GROUP BY c.id, c.name, r.name
        ORDER BY c.name`
    );
    return {
      ciudades: rows.map((c) => {
        const ultimos = Number(c.ultimos);
        const anteriores = Number(c.anteriores);
        return { id: c.id, city: c.city, region: c.region, ultimos, anteriores, ...variacion(ultimos, anteriores) };
      }),
    };
  },
  // ---------------------------------------------------------------------------------
  // PLANTILLA (comentada): como agregar una CONSULTA NUEVA. Paso 1 de 4: el SQL aqui.
  // Para usarla: copia el bloque, quita los "//" del inicio, y cambia SOLO lo marcado.
  //   - porCategoria  -> el nombre de tu metodo (el mismo que usaras en el controlador y la ruta)
  //   - categories, cat, experiences, e -> nombres de tablas y sus alias (ver db/schema.sql)
  //   - category_id, name -> columnas
  // Recuerda: una coma al final del metodo, y los valores del usuario van como $1, $2 (nunca pegados).
  //
  // async porCategoria() {
  //   const { rows } = await pool.query(
  //     `SELECT cat.name AS categoria, COUNT(e.id)::int AS experiencias
  //        FROM categories cat
  //        LEFT JOIN experiences e ON e.category_id = cat.id AND e.active
  //       GROUP BY cat.name
  //       ORDER BY cat.name`
  //   );
  //   return rows;
  // },
  // ---------------------------------------------------------------------------------
};

module.exports = coreModel;
