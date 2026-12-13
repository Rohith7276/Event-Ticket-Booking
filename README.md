# Event Ticket Booking System

A full-stack Event Ticket Booking System built using **Test-Driven Development (TDD)** with React, Vite, Tailwind CSS, Node.js, Express, and PostgreSQL.

## Live Deployments

- **Frontend (Vercel):** https://event-ticket-booking-sepia.vercel.app/
- **Backend (Render):** https://event-ticket-booking-f9t6.onrender.com

## Features & Business Rules

- **Authentication & Role-Based Access (`USER` / `ADMIN`):**
  - User registration (`POST /api/auth/register`) with `bcryptjs` password hashing and duplicate-email validation (`409`).
  - User login (`POST /api/auth/login`) issuing signed JWT tokens (`Bearer <token>`).
  - Protected routes (`authenticate` and `requireAdmin` middleware).
- **Upcoming Events & Search (Protected):**
  - `GET /api/events` lists all upcoming events (`date_time > NOW()`).
  - `GET /api/events/search` filters upcoming events by `q`, `name`, `venue`, `category`, date range (`from`, `to`), and price range (`minPrice`, `maxPrice`).
  - Admin-only `POST /api/events`, `PUT /api/events/:id`, and `DELETE /api/events/:id` with unique `event_code` enforcement (`409` on conflict).
- **Transactional Bookings & Seat Locking (Protected):**
  - `POST /api/events/:id/book` locks the event row (`SELECT ... FOR UPDATE`), validates whole-number ticket counts (`>= 1`), rejects past events and insufficient seats, calculates `total_price`, decrements `seats_available`, and records a `CONFIRMED` booking.
  - `POST /api/events/:id/add-seats` (Admin only) increments `seats_available` inside a transaction.
  - `GET /api/bookings/me` returns the authenticated user's bookings with event metadata.
  - `POST /api/bookings/:id/cancel` allows only the booking owner to cancel before the event starts, restoring `seats_available` and rejecting double cancellation.
- **Single-Page Frontend:**
  - Authentication onboarding (Login & Register tabs), Upcoming Events dashboard with multi-field search/filters, disabled `"Book"` state for sold-out or started events, `"My Bookings"` with conditional `"Cancel"` controls, and an Admin Panel for creating, editing, deleting events, and adding seats.

## Tech Stack

- **Frontend (`/frontend`):** React, Vite, Tailwind CSS, Vitest, React Testing Library, Oxlint
- **Backend (`/backend`):** Node.js, Express, PostgreSQL (`pg`), `bcryptjs`, `jsonwebtoken`, `zod`, Vitest, Supertest
- **Containerization:** Docker & Docker Compose (`docker-compose.yml`, Nginx reverse proxy for production frontend)

## Project Structure

```text
.
├── backend/
│   ├── api/index.js            # Vercel serverless entry
│   ├── src/
│   │   ├── config/db.js        # PostgreSQL pool & isolated test schema support
│   │   ├── controllers/        # authController, eventController, bookingController
│   │   ├── db/                 # schema.sql, init.js, and idempotent seed.js
│   │   ├── middleware/         # JWT authenticate & requireAdmin
│   │   ├── routes/             # authRoutes, eventRoutes, bookingRoutes
│   │   ├── services/           # Business logic & transactional queries
│   │   ├── utils/errors.js     # AppError, Zod schema parser, errorHandler
│   │   ├── app.js              # Express app export
│   │   └── server.js           # HTTP server entrypoint
│   ├── tests/                  # Vitest + Supertest integration specs
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/client.js       # Fetch wrapper & VITE_API_BASE_URL resolution
│   │   ├── components/         # AuthModal, EventsDashboard, MyBookings, AdminPanel
│   │   ├── utils/format.js     # Currency, date, and event-started helpers
│   │   ├── App.jsx
│   │   └── App.test.jsx        # Vitest + Testing Library specs
│   ├── nginx.conf
│   └── Dockerfile
└── docker-compose.yml
```

## Getting Started Locally

### 1. Backend Setup

1. Copy `backend/.env.example` to `backend/.env` and configure your PostgreSQL credentials (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL`, `JWT_SECRET`, `CORS_ORIGIN`, `PORT`).
2. Copy `backend/.env.test.example` to `backend/.env.test` (`DB_SCHEMA=test_suite`, `JWT_SECRET=test-jwt-secret-key`) so automated tests run in an isolated PostgreSQL schema without touching production data.
3. Install dependencies, initialize the database schema, seed demo data, and start the dev server:

```bash
cd backend
npm install
npm run db:init
npm run seed
npm run dev
```

## Demo Accounts & Seed Data

Running `npm run seed` (`backend/src/db/seed.js`) idempotently inserts demo accounts and sample events (`ON CONFLICT DO NOTHING` on email and `event_code`):

| Role | Email | Password |
| :--- | :--- | :--- |
| `ADMIN` | `admin@ticketbooking.demo` | `AdminPass123!` |
| `USER` | `user@ticketbooking.demo` | `UserPass123!` |

Seeded sample events include:
- **4 Upcoming Bookable Events** across `Concert` (`EVT-CONCERT-01`), `Conference` (`EVT-CONF-01`), `Sports` (`EVT-SPORTS-01`), and `Theatre` (`EVT-THEATRE-01`) with varied venues, future dates, and ticket prices.
- **1 Upcoming Sold-Out Event** (`EVT-SOLDOUT-01`, `seats_available: 0`) to demonstrate the disabled `Book` button state.
- **1 Past Event** (`EVT-PAST-01`) inserted directly into PostgreSQL to verify upcoming-only filtering and past-event protection.

### 2. Frontend Setup

1. Optionally set `VITE_API_BASE_URL` in `frontend/.env.local` (leave unset in local dev to use Vite's `/api` proxy to `http://localhost:5000`; `frontend/.env.production` targets `https://event-ticket-booking-f9t6.onrender.com`).
2. Install dependencies and start Vite:

```bash
cd frontend
npm install
npm run dev
```

### 3. Run with Docker Compose

```bash
docker compose up --build
```

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000`
- Health Check: `http://localhost:3000/api/health`

## Test Report

### Backend (`cd backend && npm test`)

- **Runner:** Vitest + Supertest against isolated PostgreSQL schema (`DB_SCHEMA=test_suite`)
- **Result:** **5 test files passed, 34 tests passed (0 failed)**
  - `tests/health.test.js` — 1 passed (DB connectivity health check)
  - `tests/auth.test.js` — 9 passed (`register`, `login`, bcrypt hashing, duplicate email `409`, `authenticate` & `requireAdmin`)
  - `tests/events.test.js` — 10 passed (`POST`/`GET`/`GET /search`/`PUT`/`DELETE`, JWT protection, upcoming filter, date/price/text filters, unique `event_code`)
  - `tests/bookings.test.js` — 12 passed (`POST /api/events/:id/book`, concurrent seat locking, past-event & whole-number validation, `POST /api/events/:id/add-seats`, `GET /api/bookings/me`, owner-only pre-start `POST /api/bookings/:id/cancel`)
  - `tests/seed.test.js` — 2 passed (seeds demo accounts + 6 sample events and verifies idempotency)

### Frontend (`cd frontend && npm test && npm run build && npm run lint`)

- **Tests:** **1 test file passed, 4 tests passed (0 failed)** (`src/App.test.jsx`)
- **Production Build:** `vite build` succeeded (22 modules bundled)
- **Lint:** `oxlint` passed with **0 warnings and 0 errors**

## Screenshots

> Add screenshots of the live application here (Login/Register, Upcoming Events Dashboard, My Bookings, and Admin Panel) before final submission.

## My AI Usage

- **Tools Used:** Antigravity (powered by Gemini).
- **How AI Was Used:**
  - Scaffolded the initial Express + PostgreSQL and Vite + React + Tailwind CSS project structure, Dockerfiles, and `docker-compose.yml`.
  - Guided strict Red → Green → Refactor TDD cycles by writing failing Supertest and React Testing Library specs first, then implementing the service/controller/component layers and refactoring shared helpers (`withTransaction`, `lockEventForUpdate`, `buildSearchWhereClause`, and frontend formatters).
  - Identified and resolved edge cases against the specification, including transactional row locking (`SELECT ... FOR UPDATE`), past-event booking/cancellation guards, owner-only cancellation enforcement, and production CORS/API base URL wiring between Vercel and Render.
- **Reflection:** Using AI within a strict TDD workflow accelerated boilerplate creation and caught subtle specification mismatches early, while requiring explicit verification of every endpoint, SQL constraint, and test run against a real PostgreSQL instance.
