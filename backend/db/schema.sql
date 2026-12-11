-- Esquema del core: Region -> City -> Experience (+ Category) y administradores
CREATE TABLE IF NOT EXISTS regions (
  id   SERIAL PRIMARY KEY,
  name VARCHAR(40) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS cities (
  id        SERIAL PRIMARY KEY,
  name      VARCHAR(60) NOT NULL,
  region_id INTEGER NOT NULL REFERENCES regions(id),
  UNIQUE (region_id, name)
);

CREATE TABLE IF NOT EXISTS categories (
  id   SERIAL PRIMARY KEY,
  name VARCHAR(40) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS experiences (
  id               SERIAL PRIMARY KEY,
  name             VARCHAR(80) NOT NULL,
  description      VARCHAR(300) NOT NULL DEFAULT '',
  city_id          INTEGER NOT NULL REFERENCES cities(id),
  category_id      INTEGER NOT NULL REFERENCES categories(id),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes BETWEEN 15 AND 720),
  price            NUMERIC(8,2) NOT NULL CHECK (price > 0 AND price <= 1000),
  active           BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (city_id, name)
);

CREATE TABLE IF NOT EXISTS admins (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role          VARCHAR(10) NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'turista'))
);
-- Para bases que ya existian sin la columna (no hace nada si ya esta):
ALTER TABLE admins ADD COLUMN IF NOT EXISTS role VARCHAR(10) NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'turista'));

-- Demanda: cada fila es una reserva de una experiencia (la usa el core para comparar ciudades).
-- ON DELETE CASCADE: si se borra la experiencia, se borran sus reservas.
CREATE TABLE IF NOT EXISTS reservations (
  id            SERIAL PRIMARY KEY,
  experience_id INTEGER NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  people        INTEGER NOT NULL CHECK (people BETWEEN 1 AND 50),
  visit_date    DATE NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
  -- Quien reservo (usuario turista). NULL si la registro el administrador o es un dato de ejemplo.
  user_id       INTEGER REFERENCES admins(id) ON DELETE SET NULL
);
-- Para bases que ya existian sin la columna (no hace nada si ya esta):
ALTER TABLE reservations ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES admins(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS reservations_experience_idx ON reservations (experience_id);
