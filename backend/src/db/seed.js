import { pathToFileURL } from "node:url";
import bcrypt from "bcryptjs";
import { pool, dbSchema } from "../config/db.js";
import { initDb } from "./init.js";

const SALT_ROUNDS = 10;

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

export const DEMO_USERS = [
  {
    name: "Demo Admin",
    email: "admin@ticketbooking.demo",
    password: "AdminPass123!",
    role: "ADMIN",
  },
  {
    name: "Demo User",
    email: "user@ticketbooking.demo",
    password: "UserPass123!",
    role: "USER",
  },
];

export function buildSeedEvents() {
  return [
    {
      event_code: "EVT-CONCERT-01",
      name: "Midnight Synthwave Tour",
      venue: "Starlight Arena",
      category: "Concert",
      date_time: daysFromNow(7),
      ticket_price: 799.0,
      seats_available: 120,
    },
    {
      event_code: "EVT-CONF-01",
      name: "Cloud Native Summit",
      venue: "Metro Convention Center",
      category: "Conference",
      date_time: daysFromNow(14),
      ticket_price: 1499.0,
      seats_available: 200,
    },
    {
      event_code: "EVT-SPORTS-01",
      name: "Championship Finals Night",
      venue: "National Stadium",
      category: "Sports",
      date_time: daysFromNow(21),
      ticket_price: 999.0,
      seats_available: 80,
    },
    {
      event_code: "EVT-THEATRE-01",
      name: "Hamlet: Modern Stage",
      venue: "Royal Playhouse",
      category: "Theatre",
      date_time: daysFromNow(28),
      ticket_price: 599.0,
      seats_available: 45,
    },
    {
      event_code: "EVT-SOLDOUT-01",
      name: "Indie Acoustic Sessions (Sold Out)",
      venue: "Velvet Lounge",
      category: "Concert",
      date_time: daysFromNow(10),
      ticket_price: 499.0,
      seats_available: 0,
    },
    {
      event_code: "EVT-PAST-01",
      name: "Winter Tech Meetup (Past)",
      venue: "Innovation Hub",
      category: "Conference",
      date_time: daysFromNow(-5),
      ticket_price: 299.0,
      seats_available: 30,
    },
  ];
}

/**
 * Idempotently seeds demo accounts and sample events into PostgreSQL.
 */
export async function seedDatabase() {
  await initDb();

  for (const account of DEMO_USERS) {
    const passwordHash = await bcrypt.hash(account.password, SALT_ROUNDS);
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      [account.name, account.email.toLowerCase(), passwordHash, account.role]
    );
  }

  for (const event of buildSeedEvents()) {
    await pool.query(
      `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (event_code) DO NOTHING`,
      [
        event.event_code,
        event.name,
        event.venue,
        event.category,
        event.date_time,
        event.ticket_price,
        event.seats_available,
      ]
    );
  }
}

const isDirectRun =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isDirectRun) {
  seedDatabase()
    .then(async () => {
      console.log(
        `Database seeded successfully${dbSchema ? ` in schema "${dbSchema}"` : ""}`
      );
      await pool.end();
    })
    .catch(async (error) => {
      console.error("Failed to seed database:", error);
      await pool.end();
      process.exit(1);
    });
}
