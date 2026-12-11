import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { pool, dbSchema } from "../config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Initializes PostgreSQL tables from schema.sql (creating DB_SCHEMA first if set).
 */
export async function initDb() {
  const schemaSql = await fs.readFile(path.join(__dirname, "schema.sql"), "utf8");
  const client = await pool.connect();

  try {
    if (dbSchema) {
      await client.query(`CREATE SCHEMA IF NOT EXISTS "${dbSchema}"`);
      await client.query(`SET search_path TO "${dbSchema}", public`);
    }
    await client.query(schemaSql);
  } finally {
    client.release();
  }
}

const isDirectRun =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isDirectRun) {
  initDb()
    .then(async () => {
      console.log(
        `Database schema initialized${dbSchema ? ` in schema "${dbSchema}"` : ""}`
      );
      await pool.end();
    })
    .catch(async (error) => {
      console.error("Failed to initialize database schema:", error);
      await pool.end();
      process.exit(1);
    });
}
