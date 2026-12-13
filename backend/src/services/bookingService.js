import { pool } from "../config/db.js";
import { AppError } from "../utils/errors.js";

/**
 * Executes a callback inside a PostgreSQL transaction, rolling back on error.
 */
async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function bookTickets({ userId, eventId, tickets }) {
  return withTransaction(async (client) => {
    const eventRes = await client.query(
      "SELECT id, date_time, ticket_price, seats_available FROM events WHERE id = $1 FOR UPDATE",
      [eventId]
    );
    if (eventRes.rows.length === 0) {
      throw new AppError("Event not found", 404);
    }

    const event = eventRes.rows[0];
    if (new Date(event.date_time) <= new Date()) {
      throw new AppError("Cannot book tickets for a past event", 400);
    }
    if (event.seats_available < tickets) {
      throw new AppError("Not enough seats available", 409);
    }

    const totalPrice = Number((Number(event.ticket_price) * tickets).toFixed(2));

    await client.query(
      "UPDATE events SET seats_available = seats_available - $1 WHERE id = $2",
      [tickets, eventId]
    );

    const bookingRes = await client.query(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
       VALUES ($1, $2, $3, $4, 'CONFIRMED')
       RETURNING *`,
      [userId, eventId, tickets, totalPrice]
    );

    return bookingRes.rows[0];
  });
}

export async function addSeatsToEvent({ eventId, seats }) {
  return withTransaction(async (client) => {
    const eventRes = await client.query(
      "SELECT id FROM events WHERE id = $1 FOR UPDATE",
      [eventId]
    );
    if (eventRes.rows.length === 0) {
      throw new AppError("Event not found", 404);
    }

    const updated = await client.query(
      "UPDATE events SET seats_available = seats_available + $1 WHERE id = $2 RETURNING *",
      [seats, eventId]
    );

    return updated.rows[0];
  });
}

export async function getUserBookings(userId) {
  const result = await pool.query(
    `SELECT b.*,
            e.event_code,
            e.name AS event_name,
            e.venue,
            e.category,
            e.date_time,
            e.ticket_price
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.user_id = $1
     ORDER BY b.booked_at DESC`,
    [userId]
  );
  return result.rows;
}

export async function cancelUserBooking({ bookingId, userId }) {
  return withTransaction(async (client) => {
    const bookingRes = await client.query(
      "SELECT * FROM bookings WHERE id = $1 FOR UPDATE",
      [bookingId]
    );
    if (bookingRes.rows.length === 0) {
      throw new AppError("Booking not found", 404);
    }

    const booking = bookingRes.rows[0];
    if (booking.user_id !== userId) {
      throw new AppError("Not authorized to cancel this booking", 403);
    }
    if (booking.status === "CANCELLED") {
      throw new AppError("Booking is already cancelled", 400);
    }

    const eventRes = await client.query(
      "SELECT id, date_time FROM events WHERE id = $1 FOR UPDATE",
      [booking.event_id]
    );
    if (
      eventRes.rows.length > 0 &&
      new Date(eventRes.rows[0].date_time) <= new Date()
    ) {
      throw new AppError(
        "Cannot cancel booking after the event has started",
        400
      );
    }

    const updatedBooking = await client.query(
      "UPDATE bookings SET status = 'CANCELLED' WHERE id = $1 RETURNING *",
      [bookingId]
    );

    await client.query(
      "UPDATE events SET seats_available = seats_available + $1 WHERE id = $2",
      [booking.tickets, booking.event_id]
    );

    return updatedBooking.rows[0];
  });
}
