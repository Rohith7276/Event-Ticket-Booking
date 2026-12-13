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

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

describe("Events API (/api/events)", () => {
  let adminToken;
  let userToken;

  const upcomingEvent = () => ({
    event_code: "EVT-101",
    name: "Tech Summit",
    venue: "Grand Convention Center",
    category: "Conference",
    date_time: daysFromNow(7),
    ticket_price: 49.99,
    seats_available: 100,
  });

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
        .send(upcomingEvent());

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        event_code: "EVT-101",
        name: "Tech Summit",
        venue: "Grand Convention Center",
        category: "Conference",
        seats_available: 100,
      });
      expect(Number(res.body.event.ticket_price)).toBe(49.99);
      expect(res.body.event.description).toBe("");
      expect(res.body.event.image_url).toBeNull();
      expect(res.body.event.organizer).toBe("Event Ticket Booking Official");
      expect(res.body.event.duration_minutes).toBe(120);
      expect(res.body.event.id).toBeTruthy();
    });

    it("persists optional description, image_url, organizer, and duration_minutes on create", async () => {
      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          ...upcomingEvent(),
          event_code: "EVT-MEDIA-01",
          description: "Keynote sessions, live workshops, and networking lounge.",
          image_url: "/banners/conference.svg",
          organizer: "TechGuild India",
          duration_minutes: 180,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        event_code: "EVT-MEDIA-01",
        description: "Keynote sessions, live workshops, and networking lounge.",
        image_url: "/banners/conference.svg",
        organizer: "TechGuild India",
        duration_minutes: 180,
      });

      const getRes = await request(app)
        .get(`/api/events/${res.body.event.id}`)
        .set("Authorization", `Bearer ${userToken}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.event.organizer).toBe("TechGuild India");
      expect(getRes.body.event.duration_minutes).toBe(180);
    });

    it("returns 409 when event_code already exists", async () => {
      const payload = upcomingEvent();
      await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(payload);

      const dupRes = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ ...payload, name: "Duplicate Event" });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toBeTruthy();
    });

    it("returns 403 when a non-admin attempts to create an event", async () => {
      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${userToken}`)
        .send(upcomingEvent());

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

  describe("GET /api/events & GET /api/events/search (Protected)", () => {
    beforeEach(async () => {
      await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(upcomingEvent());

      await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          event_code: "EVT-102",
          name: "Rock Nights Live",
          venue: "City Arena",
          category: "Music",
          date_time: daysFromNow(14),
          ticket_price: 85.0,
          seats_available: 250,
        });

      await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          event_code: "EVT-PAST",
          name: "Past Expo",
          venue: "Old Hall",
          category: "Conference",
          date_time: daysFromNow(-2),
          ticket_price: 20.0,
          seats_available: 50,
        });
    });

    it("requires authentication on GET /api/events and GET /api/events/search", async () => {
      const listRes = await request(app).get("/api/events");
      expect(listRes.status).toBe(401);

      const searchRes = await request(app)
        .get("/api/events/search")
        .query({ category: "Music" });
      expect(searchRes.status).toBe(401);
    });

    it("lists only upcoming events by default on GET /api/events", async () => {
      const res = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events.map((e) => e.event_code)).toEqual([
        "EVT-101",
        "EVT-102",
      ]);
      expect(res.body.pagination).toEqual({
        page: 1,
        limit: 50,
        totalItems: 2,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      });

      const allRes = await request(app)
        .get("/api/events")
        .query({ includePast: "true" })
        .set("Authorization", `Bearer ${adminToken}`);
      expect(allRes.status).toBe(200);
      expect(allRes.body.events).toHaveLength(3);
      expect(allRes.body.pagination).toEqual({
        page: 1,
        limit: 50,
        totalItems: 3,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      });
    });

    it("paginates GET /api/events and GET /api/events/search on the backend and defaults limit to 50", async () => {
      await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          event_code: "EVT-103",
          name: "Jazz Evenings",
          venue: "Blue Note Hall",
          category: "Music",
          date_time: daysFromNow(21),
          ticket_price: 95.0,
          seats_available: 120,
        });

      const page1 = await request(app)
        .get("/api/events")
        .query({ page: 1, limit: 2 })
        .set("Authorization", `Bearer ${userToken}`);
      expect(page1.status).toBe(200);
      expect(page1.body.events.map((e) => e.event_code)).toEqual([
        "EVT-101",
        "EVT-102",
      ]);
      expect(page1.body.pagination).toEqual({
        page: 1,
        limit: 2,
        totalItems: 3,
        totalPages: 2,
        hasNextPage: true,
        hasPrevPage: false,
      });

      const page2 = await request(app)
        .get("/api/events")
        .query({ page: 2, limit: 2 })
        .set("Authorization", `Bearer ${userToken}`);
      expect(page2.status).toBe(200);
      expect(page2.body.events.map((e) => e.event_code)).toEqual(["EVT-103"]);
      expect(page2.body.pagination).toEqual({
        page: 2,
        limit: 2,
        totalItems: 3,
        totalPages: 2,
        hasNextPage: false,
        hasPrevPage: true,
      });

      const searchPage2 = await request(app)
        .get("/api/events/search")
        .query({ category: "Music", page: 2, limit: 1 })
        .set("Authorization", `Bearer ${userToken}`);
      expect(searchPage2.status).toBe(200);
      expect(searchPage2.body.events.map((e) => e.event_code)).toEqual([
        "EVT-103",
      ]);
      expect(searchPage2.body.pagination).toEqual({
        page: 2,
        limit: 1,
        totalItems: 2,
        totalPages: 2,
        hasNextPage: false,
        hasPrevPage: true,
      });

      const invalidPage = await request(app)
        .get("/api/events")
        .query({ page: 0 })
        .set("Authorization", `Bearer ${userToken}`);
      expect(invalidPage.status).toBe(400);
    });

    it("filters upcoming events by name, category, venue, date range, and price range", async () => {
      const byCategory = await request(app)
        .get("/api/events/search")
        .set("Authorization", `Bearer ${userToken}`)
        .query({ category: "Music" });
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].event_code).toBe("EVT-102");

      const byName = await request(app)
        .get("/api/events/search")
        .set("Authorization", `Bearer ${userToken}`)
        .query({ name: "Summit" });
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].event_code).toBe("EVT-101");

      const byPriceAndDate = await request(app)
        .get("/api/events/search")
        .set("Authorization", `Bearer ${userToken}`)
        .query({
          minPrice: 60,
          maxPrice: 100,
          from: daysFromNow(10),
          to: daysFromNow(20),
        });
      expect(byPriceAndDate.status).toBe(200);
      expect(byPriceAndDate.body.events).toHaveLength(1);
      expect(byPriceAndDate.body.events[0].event_code).toBe("EVT-102");
    });

    it("rejects invalid search date filters with 400 and never leaks past events to non-admin users", async () => {
      const badFrom = await request(app)
        .get("/api/events/search")
        .set("Authorization", `Bearer ${userToken}`)
        .query({ from: "not-a-date" });
      expect(badFrom.status).toBe(400);
      expect(badFrom.body.error).toBeTruthy();

      const badTo = await request(app)
        .get("/api/events/search")
        .set("Authorization", `Bearer ${userToken}`)
        .query({ to: "invalid-timestamp" });
      expect(badTo.status).toBe(400);
      expect(badTo.body.error).toBeTruthy();

      const userIncludePast = await request(app)
        .get("/api/events/search")
        .set("Authorization", `Bearer ${userToken}`)
        .query({ includePast: "true" });
      expect(userIncludePast.status).toBe(200);
      expect(userIncludePast.body.events.map((e) => e.event_code)).toEqual([
        "EVT-101",
        "EVT-102",
      ]);

      const userPastFrom = await request(app)
        .get("/api/events/search")
        .set("Authorization", `Bearer ${userToken}`)
        .query({ from: daysFromNow(-10) });
      expect(userPastFrom.status).toBe(200);
      expect(userPastFrom.body.events.map((e) => e.event_code)).toEqual([
        "EVT-101",
        "EVT-102",
      ]);

      const adminIncludePast = await request(app)
        .get("/api/events/search")
        .set("Authorization", `Bearer ${adminToken}`)
        .query({ includePast: "true", from: daysFromNow(-10) });
      expect(adminIncludePast.status).toBe(200);
      expect(adminIncludePast.body.events.map((e) => e.event_code)).toEqual([
        "EVT-PAST",
        "EVT-101",
        "EVT-102",
      ]);
    });
  });

  describe("PUT /api/events/:id & DELETE /api/events/:id", () => {
    let createdEventId;

    beforeEach(async () => {
      const created = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(upcomingEvent());
      createdEventId = created.body.event.id;
    });

    it("updates an existing event for ADMIN", async () => {
      const res = await request(app)
        .put(`/api/events/${createdEventId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Tech Summit (Updated)",
          ticket_price: 59.5,
          description: "Updated full-day conference schedule.",
          image_url: "https://example.com/banner.jpg",
          organizer: "Global Events Co",
          duration_minutes: 240,
        });

      expect(res.status).toBe(200);
      expect(res.body.event.name).toBe("Tech Summit (Updated)");
      expect(Number(res.body.event.ticket_price)).toBe(59.5);
      expect(res.body.event.description).toBe("Updated full-day conference schedule.");
      expect(res.body.event.image_url).toBe("https://example.com/banner.jpg");
      expect(res.body.event.organizer).toBe("Global Events Co");
      expect(res.body.event.duration_minutes).toBe(240);
    });

    it("returns 409 when updating event_code to an existing code", async () => {
      const second = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          ...upcomingEvent(),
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

      const getRes = await request(app)
        .get(`/api/events/${createdEventId}`)
        .set("Authorization", `Bearer ${userToken}`);
      expect(getRes.status).toBe(404);
    });
  });
});
