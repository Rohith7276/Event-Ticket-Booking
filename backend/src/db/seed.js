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
        "Step into an unforgettable retro-futuristic audio-visual concert at Starlight Arena featuring live analog synthesizer sets, synchronized laser choreography, and opening performances by regional electronic acts. Doors open 60 minutes prior to showtime with curated food stalls, merchandise booths, and instant digital pass entry.",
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
        "Experience a grand open-air orchestral evening uniting timeless contemporary vocal classics with a 40-piece philharmonic ensemble under custom stadium acoustics and projection mapping. Gates welcome attendees two hours early with dedicated seating zones, refreshment concourses, and seamless QR ticket check-in.",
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
        "Settle into an intimate candlelit showcase celebrating stripped-back indie folk, acoustic guitars, vocal harmonies, and storytelling straight from the artists behind the songs. Enjoy relaxed open seating inside the courtyard pavilion, artisan coffee bars, and an acoustic encore session.",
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
        "Join hundreds of backend architects, SREs, and platform engineers for a full-day technical summit featuring deep-dive sessions on Kubernetes internals, distributed PostgreSQL, zero-downtime deployments, and observability pipelines. Every pass includes keynote access, hands-on workshop labs, networking lunch, and session recordings.",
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
        "A practical builder-focused conference exploring agentic application workflows, modern React architectures, API reliability, and production evaluation harnesses. Expect live code walkthroughs, architecture clinics with principal engineers, demo booths, and curated coffee breaks throughout the day.",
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
        "Connect with product managers, design systems leads, and user researchers for candid case studies on scaling consumer platforms from zero to millions of users. Your ticket covers main-stage keynotes, small-group portfolio reviews, interactive product teardown panels, and an evening networking mixer.",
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
        "Feel the roar of the crowd under the floodlights as the league's top contenders battle in the decisive season finale at National Stadium. Expect pre-match entertainment, interactive fan plazas opening 90 minutes before kickoff, giant replay screens, and the post-match championship trophy presentation.",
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
        "Witness one of the fiercest city rivalries unfold live in front of packed stands at Salt Lake Stadium with nonstop derby atmosphere from whistle to whistle. Ticket holders gain early access to team warm-ups, supporter zones, concourse dining, and hassle-free gate entry.",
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
        "Catch blistering smashes and marathon rallies courtside across back-to-back quarterfinal and semifinal sessions featuring top national and international shuttlers. Indoor climate-controlled seating offers unobstructed court sightlines, athlete meet-and-greet windows, and full tournament program access.",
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
        "Experience a gripping contemporary reimagining of Shakespeare's classic tragedy staged with stark architectural lighting, minimalist set design, and live cello accompaniment. Arrive 30 minutes early for the pre-show foyer notes and enjoy a brief post-performance Q&A with the cast and director.",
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
        "Unwind with an energetic late-evening showcase of unscripted improv games, sharp stand-up sets, and audience-inspired comedy sketches performed by touring theatre ensembles. Prithvi's intimate stage guarantees front-row energy from every seat alongside classic café refreshments before curtain call.",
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
        "An exclusive limited-capacity rooftop showcase uniting three emerging acoustic singer-songwriters for an evening of unreleased tracks and stripped-back collaborations under the city skyline. Doors open at dusk with artisan snacks, warm ambient lighting, and curated vinyl interludes.",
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
        "A black-tie symphonic gala performing romantic-era overtures, violin concertos, and dramatic orchestral suites inside the renowned NCPA auditorium. Attendees receive printed program notes on arrival and are invited to a foyer intermission reception overlooking Marine Drive.",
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
        "Community lightning talks, live architecture demos, and peer networking focused on resilient backend scaling, PostgreSQL tuning, and automated developer tooling. Held in the main Innovation Hub atrium with open Q&A tables and refreshments.",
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
         description = CASE
           WHEN LENGTH(TRIM(COALESCE(events.description, ''))) < LENGTH(EXCLUDED.description)
             THEN EXCLUDED.description
           ELSE events.description
         END,
         image_url = COALESCE(NULLIF(TRIM(COALESCE(events.image_url, '')), ''), EXCLUDED.image_url),
         organizer = COALESCE(NULLIF(TRIM(COALESCE(events.organizer, '')), ''), EXCLUDED.organizer),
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
         WHEN LENGTH(TRIM(COALESCE(description, ''))) < 220
           THEN 'Join us for ' || name || ' hosted live at ' || venue || ' in our curated ' || category || ' lineup. Arrive 45 minutes prior to start for smooth QR pass check-in, comfortable venue amenities, full schedule access, and real-time seat confirmation managed directly through Event Ticket Booking.'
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
     WHERE LENGTH(TRIM(COALESCE(description, ''))) < 220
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
