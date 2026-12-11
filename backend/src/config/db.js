import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const useSsl = process.env.DB_SSL === "true";

export const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
});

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
