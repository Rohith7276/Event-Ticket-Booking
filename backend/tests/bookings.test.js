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

describe("Bookings & Seat Management API", () => {
  let adminToken;
  let userToken;
  let otherUserToken;
  let eventId;

  async function seedUsersAndEvent(seats = 5) {
    await request(app).post("/api/auth/register").send({
      name: "Admin",
      email: "admin-book@example.com",
      password: "Password123!",
    });
    await pool.query("UPDATE users SET role = 'ADMIN' WHERE email = $1", [
      "admin-book@example.com",
    ]);
    const adminLogin = await request(app).post("/api/auth/login").send({
      email: "admin-book@example.com",
      password: "Password123!",
    });
    adminToken = adminLogin.body.token;

    await request(app).post("/api/auth/register").send({
      name: "Buyer One",
      email: "buyer1@example.com",
      password: "Password123!",
    });
    const userLogin = await request(app).post("/api/auth/login").send({
      email: "buyer1@example.com",
      password: "Password123!",
    });
    userToken = userLogin.body.token;

    await request(app).post("/api/auth/register").send({
      name: "Buyer Two",
      email: "buyer2@example.com",
      password: "Password123!",
    });
    const otherLogin = await request(app).post("/api/auth/login").send({
      email: "buyer2@example.com",
      password: "Password123!",
    });
    otherUserToken = otherLogin.body.token;

    const eventRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        event_code: "EVT-BOOK-1",
        name: "Jazz Gala",
        venue: "Symphony Hall",
        category: "Music",
        date_time: "2026-12-28T19:30:00.000Z",
        ticket_price: 50,
        seats_available: seats,
      });
    eventId = eventRes.body.event.id;
  }

  beforeAll(async () => {
    await initDb();
  });

  beforeEach(async () => {
    await pool.query(
      "TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE"
    );
    await seedUsersAndEvent(5);
  });

  afterAll(async () => {
    await pool.end();
  });

  describe("POST /api/book", () => {
    it("books tickets, calculates total_price, and decrements seats_available", async () => {
      const res = await request(app)
        .post("/api/book")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ event_id: eventId, tickets: 2 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        event_id: eventId,
        tickets: 2,
        status: "CONFIRMED",
      });
      expect(Number(res.body.booking.total_price)).toBe(100);

      const eventRes = await request(app).get(`/api/events/${eventId}`);
      expect(eventRes.body.event.seats_available).toBe(3);
    });

    it("rejects booking with 409 when requested tickets exceed seats_available", async () => {
      const res = await request(app)
        .post("/api/book")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ event_id: eventId, tickets: 6 });

      expect(res.status).toBe(409);
      expect(res.body.error).toBeTruthy();

      const eventRes = await request(app).get(`/api/events/${eventId}`);
      expect(eventRes.body.event.seats_available).toBe(5);
    });

    it("prevents overselling under concurrent requests via transactional seat locking", async () => {
      const [res1, res2] = await Promise.all([
        request(app)
          .post("/api/book")
          .set("Authorization", `Bearer ${userToken}`)
          .send({ event_id: eventId, tickets: 4 }),
        request(app)
          .post("/api/book")
          .set("Authorization", `Bearer ${otherUserToken}`)
          .send({ event_id: eventId, tickets: 4 }),
      ]);

      const statuses = [res1.status, res2.status].sort();
      expect(statuses).toEqual([201, 409]);

      const eventRes = await request(app).get(`/api/events/${eventId}`);
      expect(eventRes.body.event.seats_available).toBe(1);
    });

    it("returns 401 when unauthenticated", async () => {
      const res = await request(app)
        .post("/api/book")
        .send({ event_id: eventId, tickets: 1 });

      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/add-seats", () => {
    it("allows ADMIN to add seats to an event", async () => {
      const res = await request(app)
        .post("/api/add-seats")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ event_id: eventId, seats: 10 });

      expect(res.status).toBe(200);
      expect(res.body.event.seats_available).toBe(15);
    });

    it("returns 403 when a non-admin tries to add seats", async () => {
      const res = await request(app)
        .post("/api/add-seats")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ event_id: eventId, seats: 10 });

      expect(res.status).toBe(403);
    });
  });

  describe("GET /api/bookings/me & POST /api/bookings/:id/cancel", () => {
    it("lists only the authenticated user's bookings on GET /api/bookings/me", async () => {
      await request(app)
        .post("/api/book")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ event_id: eventId, tickets: 2 });

      await request(app)
        .post("/api/book")
        .set("Authorization", `Bearer ${otherUserToken}`)
        .send({ event_id: eventId, tickets: 1 });

      const res = await request(app)
        .get("/api/bookings/me")
        .set("Authorization", `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0].tickets).toBe(2);
      expect(res.body.bookings[0].event_name).toBe("Jazz Gala");
    });

    it("cancels a confirmed booking, restores seats, and rejects double cancellation", async () => {
      const bookRes = await request(app)
        .post("/api/book")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ event_id: eventId, tickets: 3 });
      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe("CANCELLED");

      const eventRes = await request(app).get(`/api/events/${eventId}`);
      expect(eventRes.body.event.seats_available).toBe(5);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${userToken}`);
      expect(secondCancel.status).toBe(400);
    });

    it("prevents another user from cancelling someone else's booking", async () => {
      const bookRes = await request(app)
        .post("/api/book")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ event_id: eventId, tickets: 1 });
      const bookingId = bookRes.body.booking.id;

      const res = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${otherUserToken}`);

      expect(res.status).toBe(403);
    });
  });
});
