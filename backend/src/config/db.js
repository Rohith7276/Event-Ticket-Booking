import pg from "pg";
import dotenv from "dotenv";

dotenv.config({ quiet: true });
if (process.env.NODE_ENV === "test") {
  dotenv.config({ path: ".env.test", override: true, quiet: true });
}

const { Pool } = pg;

const SCHEMA_NAME_RE = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

export const dbSchema = process.env.DB_SCHEMA?.trim() || "";
if (dbSchema && !SCHEMA_NAME_RE.test(dbSchema)) {
  throw new Error(`Invalid DB_SCHEMA identifier: "${dbSchema}"`);
}

const useSsl = process.env.DB_SSL === "true";

const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: useSsl ? { rejectUnauthorized: false } : false,
    }
  : {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl: useSsl ? { rejectUnauthorized: false } : false,
    };

if (dbSchema) {
  poolConfig.options = `-c search_path=${dbSchema},public`;
}

export const pool = new Pool(poolConfig);

/**
 * Verifies PostgreSQL connectivity by executing a lightweight query.
 * @returns {Promise<{ ok: boolean, timestamp?: string, error?: string }>}
 */
export async function checkDbConnection() {
  try {
    const result = await pool.query("SELECT NOW() AS now");
    return { ok: true, timestamp: result.rows[0]?.now };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}
