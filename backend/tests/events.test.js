import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
} from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { pool } from "../src/config/db.js";
import { initDb } from "../src/db/init.js";

describe("Events API (/api/events)", () => {
  let adminToken;
  let userToken;

  const sampleEvent = {
    event_code: "EVT-101",
    name: "Tech Summit 2026",
    venue: "Grand Convention Center",
    category: "Conference",
    date_time: "2026-12-20T18:00:00.000Z",
    ticket_price: 49.99,
    seats_available: 100,
  };

  async function createAuthTokens() {
    await request(app).post("/api/auth/register").send({
      name: "Admin User",
      email: "admin-events@example.com",
      password: "Password123!",
    });
    await pool.query("UPDATE users SET role = 'ADMIN' WHERE email = $1", [
      "admin-events@example.com",
    ]);
    const adminLogin = await request(app).post("/api/auth/login").send({
      email: "admin-events@example.com",
      password: "Password123!",
    });
    adminToken = adminLogin.body.token;

    await request(app).post("/api/auth/register").send({
      name: "Normal User",
      email: "user-events@example.com",
      password: "Password123!",
    });
    const userLogin = await request(app).post("/api/auth/login").send({
      email: "user-events@example.com",
      password: "Password123!",
    });
    userToken = userLogin.body.token;
  }

  beforeAll(async () => {
    await initDb();
  });

  beforeEach(async () => {
    await pool.query(
      "TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE"
    );
    await createAuthTokens();
  });

  afterAll(async () => {
    await pool.end();
  });

  describe("POST /api/events", () => {
    it("allows an ADMIN to create an event and returns 201", async () => {
      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(sampleEvent);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        event_code: "EVT-101",
        name: "Tech Summit 2026",
        venue: "Grand Convention Center",
        category: "Conference",
        seats_available: 100,
      });
      expect(Number(res.body.event.ticket_price)).toBe(49.99);
      expect(res.body.event.id).toBeTruthy();
    });

    it("returns 409 when event_code already exists", async () => {
      await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(sampleEvent);

      const dupRes = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ...sampleEvent, name: "Duplicate Event" });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toBeTruthy();
    });

    it("returns 403 when a non-admin attempts to create an event", async () => {
      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${userToken}`)
        .send(sampleEvent);

      expect(res.status).toBe(403);
    });

    it("returns 400 for invalid event payload", async () => {
      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "Incomplete" });

      expect(res.status).toBe(400);
    });
  });

  describe("GET /api/events & GET /api/events/search", () => {
    beforeEach(async () => {
      await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(sampleEvent);
      await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          event_code: "EVT-102",
          name: "Rock Nights Live",
          venue: "City Arena",
          category: "Music",
          date_time: "2026-12-25T20:00:00.000Z",
          ticket_price: 85.0,
          seats_available: 250,
        });
    });

    it("lists all events on GET /api/events", async () => {
      const res = await request(app).get("/api/events");

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
    });

    it("filters events by query, category, and venue on GET /api/events/search", async () => {
      const byCategory = await request(app)
        .get("/api/events/search")
        .query({ category: "Music" });
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].event_code).toBe("EVT-102");

      const byQuery = await request(app)
        .get("/api/events/search")
        .query({ q: "Summit" });
      expect(byQuery.status).toBe(200);
      expect(byQuery.body.events).toHaveLength(1);
      expect(byQuery.body.events[0].event_code).toBe("EVT-101");
    });
  });

  describe("PUT /api/events/:id & DELETE /api/events/:id", () => {
    let createdEventId;

    beforeEach(async () => {
      const created = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(sampleEvent);
      createdEventId = created.body.event.id;
    });

    it("updates an existing event for ADMIN", async () => {
      const res = await request(app)
        .put(`/api/events/${createdEventId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "Tech Summit 2026 (Updated)", ticket_price: 59.5 });

      expect(res.status).toBe(200);
      expect(res.body.event.name).toBe("Tech Summit 2026 (Updated)");
      expect(Number(res.body.event.ticket_price)).toBe(59.5);
    });

    it("returns 409 when updating event_code to an existing code", async () => {
      const second = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          ...sampleEvent,
          event_code: "EVT-999",
          name: "Other Event",
        });

      const res = await request(app)
        .put(`/api/events/${second.body.event.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ event_code: "EVT-101" });

      expect(res.status).toBe(409);
    });

    it("deletes an existing event for ADMIN and returns 404 thereafter", async () => {
      const delRes = await request(app)
        .delete(`/api/events/${createdEventId}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(delRes.status).toBe(200);

      const getRes = await request(app).get(`/api/events/${createdEventId}`);
      expect(getRes.status).toBe(404);
    });
  });
});
