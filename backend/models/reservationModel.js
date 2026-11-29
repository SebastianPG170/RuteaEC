const pool = require('./db');

const reservationModel = {
  async list() {
    const { rows } = await pool.query(
      `SELECT r.id, r.people, to_char(r.visit_date, 'YYYY-MM-DD') AS visit_date,
              e.name AS experience, c.name AS city
         FROM reservations r
         JOIN experiences e ON e.id = r.experience_id
         JOIN cities c ON c.id = e.city_id
        ORDER BY r.visit_date DESC, r.id DESC
        LIMIT 200`
    );
    return rows;
  },
  async create(v) {
    await pool.query(
      'INSERT INTO reservations (experience_id, people, visit_date) VALUES ($1, $2, $3)',
      [v.experienceId, v.people, v.visitDate]
    );
  },
  // Devuelve true si borro una fila, false si ese id no existia
  async remove(id) {
    const { rowCount } = await pool.query('DELETE FROM reservations WHERE id = $1', [id]);
    return rowCount === 1;
  },
};

module.exports = reservationModel;
