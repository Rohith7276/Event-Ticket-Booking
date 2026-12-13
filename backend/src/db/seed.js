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
      venue: "Starlight Arena, Bengaluru",
      category: "Concert",
      date_time: daysFromNow(7),
      ticket_price: 799.0,
      seats_available: 120,
    },
    {
      event_code: "EVT-CONCERT-02",
      name: "Arijit & Symphony Live",
      venue: "DY Patil Stadium, Mumbai",
      category: "Concert",
      date_time: daysFromNow(16),
      ticket_price: 1999.0,
      seats_available: 250,
    },
    {
      event_code: "EVT-CONCERT-03",
      name: "Acoustic Unplugged Evening",
      venue: "Phoenix Marketcity, Pune",
      category: "Concert",
      date_time: daysFromNow(24),
      ticket_price: 499.0,
      seats_available: 75,
    },
    {
      event_code: "EVT-CONF-01",
      name: "Cloud Native Summit",
      venue: "Metro Convention Center, Hyderabad",
      category: "Conference",
      date_time: daysFromNow(14),
      ticket_price: 1499.0,
      seats_available: 200,
    },
    {
      event_code: "EVT-CONF-02",
      name: "AI & Full-Stack Builders Con",
      venue: "KTPO Trade Center, Bengaluru",
      category: "Conference",
      date_time: daysFromNow(19),
      ticket_price: 1299.0,
      seats_available: 150,
    },
    {
      event_code: "EVT-CONF-03",
      name: "Product Craft India",
      venue: "Jio World Convention, Mumbai",
      category: "Conference",
      date_time: daysFromNow(32),
      ticket_price: 2499.0,
      seats_available: 90,
    },
    {
      event_code: "EVT-SPORTS-01",
      name: "Championship Finals Night",
      venue: "National Stadium, New Delhi",
      category: "Sports",
      date_time: daysFromNow(21),
      ticket_price: 999.0,
      seats_available: 80,
    },
    {
      event_code: "EVT-SPORTS-02",
      name: "Super League Derby Match",
      venue: "Salt Lake Stadium, Kolkata",
      category: "Sports",
      date_time: daysFromNow(12),
      ticket_price: 699.0,
      seats_available: 180,
    },
    {
      event_code: "EVT-SPORTS-03",
      name: "Pro Badminton Masters Open",
      venue: "Gachibowli Indoor Arena, Hyderabad",
      category: "Sports",
      date_time: daysFromNow(30),
      ticket_price: 549.0,
      seats_available: 65,
    },
    {
      event_code: "EVT-THEATRE-01",
      name: "Hamlet: Modern Stage",
      venue: "Royal Playhouse, Chennai",
      category: "Theatre",
      date_time: daysFromNow(28),
      ticket_price: 599.0,
      seats_available: 45,
    },
    {
      event_code: "EVT-THEATRE-02",
      name: "Midnight Comedy & Improv Gala",
      venue: "Prithvi Theatre, Mumbai",
      category: "Theatre",
      date_time: daysFromNow(9),
      ticket_price: 399.0,
      seats_available: 60,
    },
    {
      event_code: "EVT-SOLDOUT-01",
      name: "Indie Acoustic Sessions (Sold Out)",
      venue: "Velvet Lounge, Bengaluru",
      category: "Concert",
      date_time: daysFromNow(10),
      ticket_price: 499.0,
      seats_available: 0,
    },
    {
      event_code: "EVT-SOLDOUT-02",
      name: "Grand Classical Orchestra (Sold Out)",
      venue: "NCPA Auditorium, Mumbai",
      category: "Theatre",
      date_time: daysFromNow(25),
      ticket_price: 1199.0,
      seats_available: 0,
    },
    {
      event_code: "EVT-PAST-01",
      name: "Winter Tech Meetup (Past)",
      venue: "Innovation Hub, Pune",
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
