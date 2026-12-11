const pool = require('./db');

const adminModel = {
  async findByEmail(email) {
    const { rows } = await pool.query('SELECT id, email, password_hash, role FROM admins WHERE email = $1', [email]);
    return rows[0] || null;
  },
  // role: 'admin' (por defecto) o 'turista'
  async upsert(email, passwordHash, role = 'admin') {
    await pool.query(
      `INSERT INTO admins (email, password_hash, role) VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = EXCLUDED.role`,
      [email, passwordHash, role]
    );
  },
};

module.exports = adminModel;
