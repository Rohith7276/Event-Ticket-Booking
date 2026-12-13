import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
} from "vitest";
import bcrypt from "bcryptjs";
import { pool } from "../src/config/db.js";
import { initDb } from "../src/db/init.js";
import { seedDatabase } from "../src/db/seed.js";

describe("Database Seed Script (seedDatabase)", () => {
  beforeAll(async () => {
    await initDb();
  });

  beforeEach(async () => {
    await pool.query(
      "TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE"
    );
  });

  afterAll(async () => {
    await pool.end();
  });

  it("seeds 1 admin, 1 regular user, 13 upcoming events, 2 sold-out events, and 1 past event", async () => {
    await seedDatabase();

    const usersRes = await pool.query(
      "SELECT email, role, password_hash FROM users ORDER BY role ASC"
    );
    expect(usersRes.rows).toHaveLength(2);
    expect(usersRes.rows.map((u) => u.role)).toEqual(["ADMIN", "USER"]);

    const admin = usersRes.rows.find((u) => u.role === "ADMIN");
    const user = usersRes.rows.find((u) => u.role === "USER");
    expect(await bcrypt.compare("AdminPass123!", admin.password_hash)).toBe(true);
    expect(await bcrypt.compare("UserPass123!", user.password_hash)).toBe(true);

    const eventsRes = await pool.query("SELECT * FROM events");
    expect(eventsRes.rows).toHaveLength(14);

    const now = new Date();
    const upcoming = eventsRes.rows.filter((e) => new Date(e.date_time) > now);
    const past = eventsRes.rows.filter((e) => new Date(e.date_time) <= now);
    const soldOut = eventsRes.rows.filter((e) => e.seats_available === 0);

    expect(upcoming.length).toBeGreaterThanOrEqual(12);
    expect(past).toHaveLength(1);
    expect(soldOut).toHaveLength(2);

    const categories = new Set(upcoming.map((e) => e.category));
    expect(categories).toEqual(
      new Set(["Concert", "Conference", "Sports", "Theatre"])
    );

    expect(
      eventsRes.rows.every(
        (e) =>
          typeof e.description === "string" &&
          e.description.trim().length >= 220 &&
          typeof e.image_url === "string" &&
          e.image_url.startsWith("/banners/") &&
          typeof e.organizer === "string" &&
          e.organizer.length > 0 &&
          Number(e.duration_minutes) > 0
      )
    ).toBe(true);
  });

  it("is idempotent when executed multiple times", async () => {
    await seedDatabase();
    await seedDatabase();

    const usersCount = await pool.query("SELECT COUNT(*)::int AS count FROM users");
    const eventsCount = await pool.query("SELECT COUNT(*)::int AS count FROM events");

    expect(usersCount.rows[0].count).toBe(2);
    expect(eventsCount.rows[0].count).toBe(14);
  });

  it("backfills description, image_url, organizer, and duration_minutes for existing non-seed events", async () => {
    await pool.query(
      `INSERT INTO events (
         event_code, name, venue, category, date_time, ticket_price, seats_available,
         description, image_url, organizer, duration_minutes
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, '', NULL, NULL, NULL)`,
      [
        "EVT-CUSTOM-01",
        "Legacy Jazz Night",
        "Blue Note Hall",
        "Concert",
        new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        650.0,
        40,
      ]
    );

    await seedDatabase();

    const customRes = await pool.query(
      "SELECT * FROM events WHERE event_code = $1",
      ["EVT-CUSTOM-01"]
    );
    expect(customRes.rows).toHaveLength(1);
    const customEvent = customRes.rows[0];
    expect(customEvent.description).toContain("Legacy Jazz Night");
    expect(customEvent.description.trim().length).toBeGreaterThanOrEqual(220);
    expect(customEvent.image_url).toBe("/banners/concert.svg");
    expect(customEvent.organizer).toBe("Event Ticket Booking Official");
    expect(customEvent.duration_minutes).toBe(120);
  });
});
