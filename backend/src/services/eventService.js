import { pool } from "../config/db.js";
import { AppError } from "../utils/errors.js";

async function ensureUniqueEventCode(eventCode, excludeId = null) {
  const query = excludeId
    ? "SELECT id FROM events WHERE event_code = $1 AND id <> $2"
    : "SELECT id FROM events WHERE event_code = $1";
  const params = excludeId ? [eventCode, excludeId] : [eventCode];

  const existing = await pool.query(query, params);
  if (existing.rows.length > 0) {
    throw new AppError("Event code already exists", 409);
  }
}

export async function createEvent(data) {
  await ensureUniqueEventCode(data.event_code);

  const result = await pool.query(
    `INSERT INTO events (
       event_code, name, venue, category, date_time, ticket_price, seats_available,
       description, image_url, organizer, duration_minutes
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [
      data.event_code,
      data.name,
      data.venue,
      data.category,
      data.date_time,
      data.ticket_price,
      data.seats_available,
      data.description ?? "",
      data.image_url ?? null,
      data.organizer ?? "Event Ticket Booking Official",
      data.duration_minutes ?? 120,
    ]
  );

  return result.rows[0];
}

export async function listEvents({ includePast = false } = {}) {
  const whereClause = includePast ? "" : "WHERE date_time > NOW()";
  const result = await pool.query(
    `SELECT * FROM events ${whereClause} ORDER BY date_time ASC, created_at ASC`
  );
  return result.rows;
}

function buildSearchWhereClause(filters) {
  const conditions = [];
  const params = [];

  const addParam = (value) => {
    params.push(value);
    return `$${params.length}`;
  };

  if (filters.includePast !== "true" && !filters.from) {
    conditions.push("date_time > NOW()");
  }

  if (filters.q) {
    const p = addParam(`%${filters.q}%`);
    conditions.push(
      `(name ILIKE ${p} OR venue ILIKE ${p} OR category ILIKE ${p} OR event_code ILIKE ${p} OR organizer ILIKE ${p} OR description ILIKE ${p})`
    );
  }

  const textFilters = [
    ["name", "name"],
    ["category", "category"],
    ["venue", "venue"],
  ];
  for (const [key, column] of textFilters) {
    if (filters[key]) {
      conditions.push(`${column} ILIKE ${addParam(`%${filters[key]}%`)}`);
    }
  }

  const rangeFilters = [
    ["from", "date_time", ">="],
    ["to", "date_time", "<="],
    ["minPrice", "ticket_price", ">="],
    ["maxPrice", "ticket_price", "<="],
  ];
  for (const [key, column, operator] of rangeFilters) {
    if (filters[key] !== undefined) {
      conditions.push(`${column} ${operator} ${addParam(filters[key])}`);
    }
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  return { whereClause, params };
}

export async function searchEvents(filters = {}) {
  const { whereClause, params } = buildSearchWhereClause(filters);
  const result = await pool.query(
    `SELECT * FROM events ${whereClause} ORDER BY date_time ASC, created_at ASC`,
    params
  );
  return result.rows;
}

export async function getEventById(id) {
  const result = await pool.query("SELECT * FROM events WHERE id = $1", [id]);
  if (result.rows.length === 0) {
    throw new AppError("Event not found", 404);
  }
  return result.rows[0];
}

export async function updateEvent(id, updates) {
  await getEventById(id);

  if (updates.event_code) {
    await ensureUniqueEventCode(updates.event_code, id);
  }

  const allowedFields = [
    "event_code",
    "name",
    "venue",
    "category",
    "date_time",
    "ticket_price",
    "seats_available",
    "description",
    "image_url",
    "organizer",
    "duration_minutes",
  ];
  const setClauses = [];
  const params = [];

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      params.push(updates[field]);
      setClauses.push(`${field} = $${params.length}`);
    }
  }

  params.push(id);
  const result = await pool.query(
    `UPDATE events SET ${setClauses.join(", ")} WHERE id = $${params.length} RETURNING *`,
    params
  );

  return result.rows[0];
}

export async function deleteEvent(id) {
  const result = await pool.query(
    "DELETE FROM events WHERE id = $1 RETURNING *",
    [id]
  );
  if (result.rows.length === 0) {
    throw new AppError("Event not found", 404);
  }
  return result.rows[0];
}
