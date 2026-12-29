/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");
const { createPool } = require("./pg-config");

const SCHEMA_PATH = path.join(__dirname, "schema-pg.sql");
const BACKUP_DIR = path.join(__dirname, "..", "backups", "json");

const TABLES = [
  "tiempos_liturgicos",
  "canciones",
  "calendario_liturgico",
  "admin_rate_limits",
];

function quoteIdent(name) {
  return `"${name.replace(/"/g, '""')}"`;
}

async function insertTable(pool, table, rows) {
  if (!rows || rows.length === 0) return 0;

  for (const row of rows) {
    const columns = Object.keys(row);
    const values = columns.map((column) => row[column]);
    const placeholders = columns.map((_, index) => `$${index + 1}`).join(", ");
    const sql = `INSERT INTO ${quoteIdent(table)} (${columns.map(quoteIdent).join(", ")}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`;
    await pool.query(sql, values);
  }

  return rows.length;
}

async function main() {
  if (!fs.existsSync(SCHEMA_PATH)) {
    throw new Error(`No existe el esquema: ${SCHEMA_PATH}`);
  }
  if (!fs.existsSync(BACKUP_DIR)) {
    throw new Error(`No existe la carpeta de backup: ${BACKUP_DIR}`);
  }

  const pool = createPool();

  try {
    await pool.query(fs.readFileSync(SCHEMA_PATH, "utf8"));

    const counts = {};
    for (const table of TABLES) {
      const file = path.join(BACKUP_DIR, `${table}.json`);
      if (!fs.existsSync(file)) {
        counts[table] = "sin archivo";
        continue;
      }
      const rows = JSON.parse(fs.readFileSync(file, "utf8"));
      counts[table] = await insertTable(pool, table, rows);
    }

    for (const table of ["tiempos_liturgicos", "canciones", "calendario_liturgico"]) {
      await pool.query(
        `SELECT setval(pg_get_serial_sequence($1, 'id'), GREATEST((SELECT COALESCE(MAX(id), 1) FROM ${quoteIdent(table)}), 1))`,
        [table]
      );
    }

    for (const table of TABLES) {
      const { rows } = await pool.query(`SELECT COUNT(*)::int AS total FROM ${quoteIdent(table)}`);
      console.log(`- ${table}: ${rows[0].total} filas (insertadas en esta corrida: ${counts[table]})`);
    }
    console.log("Restauracion completada.");
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
