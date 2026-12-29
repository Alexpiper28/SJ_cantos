CREATE TABLE IF NOT EXISTS tiempos_liturgicos (
  id SERIAL PRIMARY KEY,
  nombre varchar(100) NOT NULL,
  color varchar(20) NOT NULL
);

CREATE TABLE IF NOT EXISTS canciones (
  id SERIAL PRIMARY KEY,
  titulo varchar(150) NOT NULL,
  slug varchar(150) NOT NULL UNIQUE,
  autor varchar(150),
  instrumento varchar(50) DEFAULT 'Guitarra',
  tono_original varchar(10),
  categoria varchar(255),
  tiempo_liturgico varchar(255),
  letra text NOT NULL,
  audio_url varchar(500),
  letra_tiempos text,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  creado_por varchar(50)
);

CREATE TABLE IF NOT EXISTS calendario_liturgico (
  id SERIAL PRIMARY KEY,
  fecha_inicio date NOT NULL,
  fecha_fin date NOT NULL,
  tiempo_id integer REFERENCES tiempos_liturgicos (id),
  celebracion varchar(200)
);

CREATE INDEX IF NOT EXISTS calendario_liturgico_tiempo_id_idx
  ON calendario_liturgico (tiempo_id);

CREATE TABLE IF NOT EXISTS admin_rate_limits (
  key_hash char(64) PRIMARY KEY,
  scope varchar(64) NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  blocked_until timestamp,
  last_attempt_at timestamp NOT NULL,
  created_at timestamp NOT NULL,
  updated_at timestamp NOT NULL
);
