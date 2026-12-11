import { pool } from "../config/db.js";
import { AppError } from "../utils/errors.js";

export async function bookTickets({ userId, eventId, tickets }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const eventRes = await client.query(
      "SELECT id, ticket_price, seats_available FROM events WHERE id = $1 FOR UPDATE",
      [eventId]
    );
    if (eventRes.rows.length === 0) {
      throw new AppError("Event not found", 404);
    }

    const event = eventRes.rows[0];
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

    await client.query("COMMIT");
    return bookingRes.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function addSeatsToEvent({ eventId, seats }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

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

    await client.query("COMMIT");
    return updated.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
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

export async function cancelUserBooking({ bookingId, userId, role }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const bookingRes = await client.query(
      "SELECT * FROM bookings WHERE id = $1 FOR UPDATE",
      [bookingId]
    );
    if (bookingRes.rows.length === 0) {
      throw new AppError("Booking not found", 404);
    }

    const booking = bookingRes.rows[0];
    if (booking.user_id !== userId && role !== "ADMIN") {
      throw new AppError("Not authorized to cancel this booking", 403);
    }
    if (booking.status === "CANCELLED") {
      throw new AppError("Booking is already cancelled", 400);
    }

    await client.query("SELECT id FROM events WHERE id = $1 FOR UPDATE", [
      booking.event_id,
    ]);

    const updatedBooking = await client.query(
      "UPDATE bookings SET status = 'CANCELLED' WHERE id = $1 RETURNING *",
      [bookingId]
    );

    await client.query(
      "UPDATE events SET seats_available = seats_available + $1 WHERE id = $2",
      [booking.tickets, booking.event_id]
    );

    await client.query("COMMIT");
    return updatedBooking.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
