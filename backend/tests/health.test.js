import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { pool, dbSchema } from "../src/config/db.js";
import { initDb } from "../src/db/init.js";

describe("GET /api/health", () => {
  beforeAll(async () => {
    await initDb();
  });

  afterAll(async () => {
    await pool.end();
  });

  it("returns 200 ok with database connectivity", async () => {
    expect(dbSchema).toBe("test_suite");
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.database.ok).toBe(true);
    expect(res.body.database.timestamp).toBeTruthy();
  });
});
