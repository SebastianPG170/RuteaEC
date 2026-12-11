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
  // Una fila por experiencia ACTIVA con lo que RESERVARON LOS TURISTAS en el rango de fechas de VISITA (inclusive).
  // Las reservas que registra el administrador (user_id NULL) o hechas por un admin no cuentan:
  // solo las de usuarios con rol 'turista'.
  // Las condiciones van en el ON del LEFT JOIN (no en el WHERE) para que las experiencias sin reservas
  // en ese rango sigan apareciendo con 0 en vez de desaparecer.
  async ranking(desde, hasta) {
    const { rows } = await pool.query(
      `SELECT e.id, e.name, e.duration_minutes, c.name AS city, r.name AS region, cat.name AS category,
              COALESCE(SUM(rs.people), 0)::int AS personas,
              COUNT(rs.id)::int AS reservas
         FROM experiences e
         JOIN cities c ON c.id = e.city_id
         JOIN regions r ON r.id = c.region_id
         JOIN categories cat ON cat.id = e.category_id
         LEFT JOIN reservations rs ON rs.experience_id = e.id AND rs.visit_date BETWEEN $1 AND $2
                              AND rs.user_id IN (SELECT id FROM admins WHERE role = 'turista')
        WHERE e.active
        GROUP BY e.id, c.name, r.name, cat.name
        ORDER BY e.name`,
      [desde, hasta]
    );
    return rows.map((x) => ({ ...x, personas: Number(x.personas), reservas: Number(x.reservas) }));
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
  // ---------------------------------------------------------------------------------
  // PLANTILLA DE REPORTE (comentada). Paso 1 de 4: el SQL. Ver tambien PLANTILLA_REPORTE.md
  // Cuando te pidan un reporte, quita los "//" y cambia SOLO segun lo que pidan:
  //   * AGRUPAR POR (elige UNA variante de FROM y GROUP BY, y el campo "grupo" del SELECT):
  //       REGION    -> FROM regions r LEFT JOIN cities c ON c.region_id = r.id
  //                    LEFT JOIN experiences e ON e.city_id = c.id          | grupo: r.name | GROUP BY r.name
  //       CIUDAD    -> FROM cities c LEFT JOIN experiences e ON e.city_id = c.id
  //                                                                         | grupo: c.name | GROUP BY c.name
  //       CATEGORIA -> FROM categories cat LEFT JOIN experiences e ON e.category_id = cat.id
  //                                                                         | grupo: cat.name | GROUP BY cat.name
  //       MES       -> FROM reservations rs (sin JOIN)  | grupo: TO_CHAR(DATE_TRUNC('month', rs.visit_date), 'YYYY-MM')
  //                    | GROUP BY 1 | y el filtro de fechas va en WHERE, no en el ON
  //   * MEDIDAS: COUNT(rs.id) = reservas, SUM(rs.people) = personas, COUNT(DISTINCT e.id) = experiencias,
  //              ROUND(AVG(e.price), 2) = precio promedio.
  //   * FECHAS: $1 = desde y $2 = hasta (formato AAAA-MM-DD). Van como parametros, nunca pegados al texto.
  //
  // async reporte(desde, hasta) {
  //   const { rows } = await pool.query(
  //     `SELECT r.name AS grupo,
  //             COUNT(rs.id)::int AS reservas,
  //             COALESCE(SUM(rs.people), 0)::int AS personas
  //        FROM regions r
  //        LEFT JOIN cities c ON c.region_id = r.id
  //        LEFT JOIN experiences e ON e.city_id = c.id
  //        LEFT JOIN reservations rs ON rs.experience_id = e.id
  //                                 AND rs.visit_date BETWEEN $1 AND $2
  //       GROUP BY r.name
  //       ORDER BY personas DESC`,
  //     [desde, hasta]
  //   );
  //   return rows;
  // },
  // ---------------------------------------------------------------------------------
};

module.exports = coreModel;
