# Event Ticket Booking System

Full-stack Ticket Booking System built with React, Vite, Tailwind CSS, Node.js, Express, and PostgreSQL.

## Live Deployments

- **Frontend (Render):** https://event-ticket-booking-f9t6.onrender.com
- **Backend (Vercel):** https://event-ticket-booking-sepia.vercel.app/

## Tech Stack

- **Frontend (`/frontend`):** React, Vite, Tailwind CSS
- **Backend (`/backend`):** Node.js, Express, PostgreSQL (`pg`)
- **Containerization:** Docker & Docker Compose (`docker-compose.yml`, Nginx reverse proxy for production frontend)

## Project Structure

```text
.
├── backend/            # Express API and PostgreSQL connection pool
│   ├── src/
│   │   ├── config/db.js
│   │   └── index.js
│   ├── .env.example
│   └── Dockerfile
├── frontend/           # Vite + React + Tailwind CSS client
│   ├── src/
│   ├── nginx.conf
│   └── Dockerfile
└── docker-compose.yml  # Multi-service container setup
```

## Getting Started

### 1. Configure Environment Variables

Copy `backend/.env.example` to `backend/.env` and set your PostgreSQL credentials (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL`, `PORT`).

### 2. Run with Docker Compose

```bash
docker compose up --build
```

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000`
- Health Check: `http://localhost:3000/api/health`

### 3. Run Locally (Without Docker)

**Backend:**
```bash
cd backend
npm install
npm run dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```
