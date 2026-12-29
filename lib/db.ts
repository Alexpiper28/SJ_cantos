import { Pool, type PoolConfig } from "pg";

function getRequiredEnv(name: string, fallback?: string) {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const dbPort = Number(process.env.DB_PORT ?? "5432");
const dbSslEnabled = process.env.DB_SSL === "true";
const dbSslCa = process.env.DB_SSL_CA?.replace(/\\n/g, "\n");
const dbSslRejectUnauthorized = process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false";

const ssl: PoolConfig["ssl"] = dbSslEnabled
  ? {
      ...(dbSslCa ? { ca: dbSslCa } : {}),
      rejectUnauthorized: dbSslRejectUnauthorized,
    }
  : undefined;

const poolConfig: PoolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 5000,
      ...(ssl ? { ssl } : {}),
    }
  : {
      host: getRequiredEnv("DB_HOST", "localhost"),
      port: Number.isFinite(dbPort) ? dbPort : 5432,
      user: getRequiredEnv("DB_USER", "postgres"),
      password: process.env.DB_PASSWORD ?? "",
      database: getRequiredEnv("DB_NAME", "cantos_misa"),
      connectionTimeoutMillis: 5000,
      ...(ssl ? { ssl } : {}),
    };

export function getDbConfigSummary() {
  return {
    host: process.env.DATABASE_URL ? "(desde DATABASE_URL)" : (process.env.DB_HOST ?? "localhost"),
    port: Number.isFinite(dbPort) ? dbPort : 5432,
    database: process.env.DB_NAME ?? "cantos_misa",
    ssl: dbSslEnabled,
    rejectUnauthorized: dbSslRejectUnauthorized,
    caLength: dbSslCa?.length ?? 0,
  };
}

const globalForDb = globalThis as typeof globalThis & {
  pgPool?: Pool;
};

export const pool = globalForDb.pgPool ?? new Pool(poolConfig);

if (process.env.NODE_ENV !== "production") {
  globalForDb.pgPool = pool;
}
