import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
} from "vitest";
import express from "express";
import request from "supertest";
import app from "../src/app.js";
import { pool } from "../src/config/db.js";
import { initDb } from "../src/db/init.js";
import { authenticate, requireAdmin } from "../src/middleware/authMiddleware.js";

describe("Auth API & Middleware", () => {
  beforeAll(async () => {
    await initDb();
  });

  beforeEach(async () => {
    await pool.query("TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE");
  });

  afterAll(async () => {
    await pool.end();
  });

  describe("POST /api/auth/register", () => {
    it("registers a new user with 201 and stores a bcrypt password hash", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Alice Johnson",
        email: "alice@example.com",
        password: "Password123!",
      });

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({
        name: "Alice Johnson",
        email: "alice@example.com",
        role: "USER",
      });
      expect(res.body.user.id).toBeTruthy();
      expect(res.body.user.password_hash).toBeUndefined();

      const dbRes = await pool.query(
        "SELECT password_hash, role FROM users WHERE email = $1",
        ["alice@example.com"]
      );
      expect(dbRes.rows).toHaveLength(1);
      expect(dbRes.rows[0].password_hash).not.toBe("Password123!");
      expect(dbRes.rows[0].password_hash).toMatch(/^\$2[aby]\$/);
      expect(dbRes.rows[0].role).toBe("USER");
    });

    it("returns 409 when registering with a duplicate email", async () => {
      await request(app).post("/api/auth/register").send({
        name: "Alice",
        email: "dup@example.com",
        password: "Password123!",
      });

      const res = await request(app).post("/api/auth/register").send({
        name: "Alice Two",
        email: "dup@example.com",
        password: "Password123!",
      });

      expect(res.status).toBe(409);
      expect(res.body.error).toBeTruthy();
    });

    it("returns 400 when required fields are missing or invalid", async () => {
      const res = await request(app).post("/api/auth/register").send({
        email: "not-an-email",
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeTruthy();
    });
  });

  describe("POST /api/auth/login", () => {
    beforeEach(async () => {
      await request(app).post("/api/auth/register").send({
        name: "Bob Smith",
        email: "bob@example.com",
        password: "SecretPassword1!",
      });
    });

    it("returns 200 with a JWT token and user role for valid credentials", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: "bob@example.com",
        password: "SecretPassword1!",
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user).toMatchObject({
        name: "Bob Smith",
        email: "bob@example.com",
        role: "USER",
      });
      expect(res.body.user.password_hash).toBeUndefined();
    });

    it("returns 401 for wrong password", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: "bob@example.com",
        password: "WrongPassword!",
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toBeTruthy();
    });

    it("returns 401 for unknown email", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: "nobody@example.com",
        password: "SecretPassword1!",
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toBeTruthy();
    });
  });

  describe("Auth middleware (authenticate & requireAdmin)", () => {
    function createProtectedTestApp() {
      const testApp = express();
      testApp.get("/protected", authenticate, (req, res) => {
        res.json({ user: req.user });
      });
      testApp.get("/admin-only", authenticate, requireAdmin, (req, res) => {
        res.json({ ok: true, role: req.user.role });
      });
      return testApp;
    }

    it("returns 401 when Authorization header is missing or invalid", async () => {
      const testApp = createProtectedTestApp();

      const missingRes = await request(testApp).get("/protected");
      expect(missingRes.status).toBe(401);

      const invalidRes = await request(testApp)
        .get("/protected")
        .set("Authorization", "Bearer invalid.jwt.token");
      expect(invalidRes.status).toBe(401);
    });

    it("returns 403 when a non-admin user hits an admin-only route", async () => {
      const testApp = createProtectedTestApp();

      await request(app).post("/api/auth/register").send({
        name: "Regular User",
        email: "user@example.com",
        password: "Password123!",
      });
      const loginRes = await request(app).post("/api/auth/login").send({
        email: "user@example.com",
        password: "Password123!",
      });

      const res = await request(testApp)
        .get("/admin-only")
        .set("Authorization", `Bearer ${loginRes.body.token}`);

      expect(res.status).toBe(403);
    });

    it("allows an ADMIN user to access an admin-only route", async () => {
      const testApp = createProtectedTestApp();

      await request(app).post("/api/auth/register").send({
        name: "Admin User",
        email: "admin@example.com",
        password: "Password123!",
      });
      await pool.query("UPDATE users SET role = 'ADMIN' WHERE email = $1", [
        "admin@example.com",
      ]);

      const loginRes = await request(app).post("/api/auth/login").send({
        email: "admin@example.com",
        password: "Password123!",
      });

      const res = await request(testApp)
        .get("/admin-only")
        .set("Authorization", `Bearer ${loginRes.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ ok: true, role: "ADMIN" });
    });
  });
});
