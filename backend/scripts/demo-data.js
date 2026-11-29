// Carga reservas de EJEMPLO para probar el comparador. Solo actua si no hay reservas todavia.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const pool = require('../models/db');

(async () => {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'db', 'demo.sql'), 'utf8');
  const { rowCount } = await pool.query(sql);
  console.log(rowCount ? `Reservas de ejemplo creadas: ${rowCount}` : 'Ya hay reservas; no se agregó nada.');
  await pool.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
