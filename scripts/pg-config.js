/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!match) continue;
    const key = match[1];
    if (process.env[key] === undefined) {
      process.env[key] = match[2].replace(/\\n/g, "\n");
    }
  }
}

loadEnvFile(path.join(__dirname, "..", ".env.local"));

function createPool() {
  const dbPort = Number(process.env.DB_PORT ?? "5432");
  const sslCa = process.env.DB_SSL_CA?.replace(/\\n/g, "\n");
  const ssl = process.env.DB_SSL === "true"
    ? {
        ...(sslCa ? { ca: sslCa } : {}),
        rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false",
      }
    : undefined;

  if (process.env.DATABASE_URL) {
    return new Pool({
      connectionString: process.env.DATABASE_URL,
      ...(ssl ? { ssl } : {}),
    });
  }

  return new Pool({
    host: process.env.DB_HOST ?? "localhost",
    port: Number.isFinite(dbPort) ? dbPort : 5432,
    user: process.env.DB_USER ?? "postgres",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "cantos_misa",
    ...(ssl ? { ssl } : {}),
  });
}

module.exports = { createPool };
