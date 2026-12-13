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
      description:
        "An immersive retro-futuristic audio-visual concert featuring live analog synths, laser choreography, and special guest sets.",
      image_url: "/banners/concert.svg",
      organizer: "Starlight Live Entertainment",
      duration_minutes: 150,
    },
    {
      event_code: "EVT-CONCERT-02",
      name: "Arijit & Symphony Live",
      venue: "DY Patil Stadium, Mumbai",
      category: "Concert",
      date_time: daysFromNow(16),
      ticket_price: 1999.0,
      seats_available: 250,
      description:
        "A grand open-air orchestral evening pairing iconic contemporary vocal hits with a 40-piece philharmonic ensemble.",
      image_url: "/banners/concert.svg",
      organizer: "Harmonic Touring India",
      duration_minutes: 180,
    },
    {
      event_code: "EVT-CONCERT-03",
      name: "Acoustic Unplugged Evening",
      venue: "Phoenix Marketcity, Pune",
      category: "Concert",
      date_time: daysFromNow(24),
      ticket_price: 499.0,
      seats_available: 75,
      description:
        "Intimate candlelit acoustic performances showcasing indie folk and stripped-back original compositions.",
      image_url: "/banners/concert.svg",
      organizer: "Velvet Note Collective",
      duration_minutes: 120,
    },
    {
      event_code: "EVT-CONF-01",
      name: "Cloud Native Summit",
      venue: "Metro Convention Center, Hyderabad",
      category: "Conference",
      date_time: daysFromNow(14),
      ticket_price: 1499.0,
      seats_available: 200,
      description:
        "Full-day engineering conference covering Kubernetes internals, distributed Postgres, observability, and platform engineering.",
      image_url: "/banners/conference.svg",
      organizer: "CloudBuilders India",
      duration_minutes: 420,
    },
    {
      event_code: "EVT-CONF-02",
      name: "AI & Full-Stack Builders Con",
      venue: "KTPO Trade Center, Bengaluru",
      category: "Conference",
      date_time: daysFromNow(19),
      ticket_price: 1299.0,
      seats_available: 150,
      description:
        "Hands-on technical tracks on agentic workflows, modern React architectures, API reliability, and production LLM systems.",
      image_url: "/banners/conference.svg",
      organizer: "DevGuild Bengaluru",
      duration_minutes: 360,
    },
    {
      event_code: "EVT-CONF-03",
      name: "Product Craft India",
      venue: "Jio World Convention, Mumbai",
      category: "Conference",
      date_time: daysFromNow(32),
      ticket_price: 2499.0,
      seats_available: 90,
      description:
        "Design systems, product strategy, and user research keynotes from principal designers and product leaders.",
      image_url: "/banners/conference.svg",
      organizer: "Craft & Scale Forum",
      duration_minutes: 300,
    },
    {
      event_code: "EVT-SPORTS-01",
      name: "Championship Finals Night",
      venue: "National Stadium, New Delhi",
      category: "Sports",
      date_time: daysFromNow(21),
      ticket_price: 999.0,
      seats_available: 80,
      description:
        "Under-the-lights season finale featuring championship knockout clashes, fan zones, and closing trophy ceremony.",
      image_url: "/banners/sports.svg",
      organizer: "National Athletics Federation",
      duration_minutes: 180,
    },
    {
      event_code: "EVT-SPORTS-02",
      name: "Super League Derby Match",
      venue: "Salt Lake Stadium, Kolkata",
      category: "Sports",
      date_time: daysFromNow(12),
      ticket_price: 699.0,
      seats_available: 180,
      description:
        "High-stakes city derby fixture under floodlights with full stadium hospitality and matchday build-up.",
      image_url: "/banners/sports.svg",
      organizer: "Eastern Football League",
      duration_minutes: 135,
    },
    {
      event_code: "EVT-SPORTS-03",
      name: "Pro Badminton Masters Open",
      venue: "Gachibowli Indoor Arena, Hyderabad",
      category: "Sports",
      date_time: daysFromNow(30),
      ticket_price: 549.0,
      seats_available: 65,
      description:
        "Quarterfinal and semifinal court sessions featuring top-seeded national and international shuttlers.",
      image_url: "/banners/sports.svg",
      organizer: "Racquet Pro Tour",
      duration_minutes: 210,
    },
    {
      event_code: "EVT-THEATRE-01",
      name: "Hamlet: Modern Stage",
      venue: "Royal Playhouse, Chennai",
      category: "Theatre",
      date_time: daysFromNow(28),
      ticket_price: 599.0,
      seats_available: 45,
      description:
        "A contemporary minimalist adaptation of Shakespeare's classic tragedy with live cello accompaniment and dynamic staging.",
      image_url: "/banners/theatre.svg",
      organizer: "Madras Repertory Players",
      duration_minutes: 135,
    },
    {
      event_code: "EVT-THEATRE-02",
      name: "Midnight Comedy & Improv Gala",
      venue: "Prithvi Theatre, Mumbai",
      category: "Theatre",
      date_time: daysFromNow(9),
      ticket_price: 399.0,
      seats_available: 60,
      description:
        "Rapid-fire improv sketches, stand-up sets, and interactive audience scenes from touring comedy ensembles.",
      image_url: "/banners/theatre.svg",
      organizer: "Stagecraft Comedy Collective",
      duration_minutes: 105,
    },
    {
      event_code: "EVT-SOLDOUT-01",
      name: "Indie Acoustic Sessions (Sold Out)",
      venue: "Velvet Lounge, Bengaluru",
      category: "Concert",
      date_time: daysFromNow(10),
      ticket_price: 499.0,
      seats_available: 0,
      description:
        "Limited-capacity rooftop showcase featuring three emerging acoustic singer-songwriters.",
      image_url: "/banners/concert.svg",
      organizer: "Velvet Lounge Sessions",
      duration_minutes: 120,
    },
    {
      event_code: "EVT-SOLDOUT-02",
      name: "Grand Classical Orchestra (Sold Out)",
      venue: "NCPA Auditorium, Mumbai",
      category: "Theatre",
      date_time: daysFromNow(25),
      ticket_price: 1199.0,
      seats_available: 0,
      description:
        "Evening symphonic gala performing romantic-era overtures and concerto suites inside NCPA Tata Theatre.",
      image_url: "/banners/theatre.svg",
      organizer: "Symphony Society Mumbai",
      duration_minutes: 140,
    },
    {
      event_code: "EVT-PAST-01",
      name: "Winter Tech Meetup (Past)",
      venue: "Innovation Hub, Pune",
      category: "Conference",
      date_time: daysFromNow(-5),
      ticket_price: 299.0,
      seats_available: 30,
      description:
        "Community lightning talks and networking evening focused on backend scaling and developer tooling.",
      image_url: "/banners/conference.svg",
      organizer: "Pune Systems Group",
      duration_minutes: 90,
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
      `INSERT INTO events (
         event_code, name, venue, category, date_time, ticket_price, seats_available,
         description, image_url, organizer, duration_minutes
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (event_code) DO UPDATE SET
         description = COALESCE(NULLIF(events.description, ''), EXCLUDED.description),
         image_url = COALESCE(events.image_url, EXCLUDED.image_url),
         organizer = COALESCE(NULLIF(events.organizer, ''), EXCLUDED.organizer),
         duration_minutes = COALESCE(events.duration_minutes, EXCLUDED.duration_minutes)`,
      [
        event.event_code,
        event.name,
        event.venue,
        event.category,
        event.date_time,
        event.ticket_price,
        event.seats_available,
        event.description,
        event.image_url,
        event.organizer,
        event.duration_minutes,
      ]
    );
  }

  await pool.query(
    `UPDATE events
     SET
       description = CASE
         WHEN TRIM(COALESCE(description, '')) = ''
           THEN 'Experience ' || name || ' live at ' || venue || ' (' || category || '). Reserve your seats now for instant ticket confirmation.'
         ELSE description
       END,
       image_url = CASE
         WHEN NULLIF(TRIM(COALESCE(image_url, '')), '') IS NULL THEN
           CASE
             WHEN LOWER(category) IN ('concert', 'music') THEN '/banners/concert.svg'
             WHEN LOWER(category) = 'conference' THEN '/banners/conference.svg'
             WHEN LOWER(category) = 'sports' THEN '/banners/sports.svg'
             WHEN LOWER(category) IN ('theatre', 'theater') THEN '/banners/theatre.svg'
             ELSE '/banners/default.svg'
           END
         ELSE image_url
       END,
       organizer = COALESCE(NULLIF(TRIM(organizer), ''), 'Event Ticket Booking Official'),
       duration_minutes = COALESCE(duration_minutes, 120)
     WHERE TRIM(COALESCE(description, '')) = ''
        OR NULLIF(TRIM(COALESCE(image_url, '')), '') IS NULL
        OR NULLIF(TRIM(COALESCE(organizer, '')), '') IS NULL
        OR duration_minutes IS NULL`
  );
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
