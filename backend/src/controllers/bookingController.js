import { z } from "zod";
import {
  addSeatsToEvent,
  bookTickets,
  cancelUserBooking,
  getUserBookings,
} from "../services/bookingService.js";
import { parseSchema } from "../utils/errors.js";

const bookSchema = z.object({
  event_id: z.string().uuid("Valid event_id is required"),
  tickets: z.coerce
    .number()
    .int("Tickets must be an integer")
    .min(1, "Must book at least 1 ticket"),
});

const addSeatsSchema = z.object({
  event_id: z.string().uuid("Valid event_id is required"),
  seats: z.coerce
    .number()
    .int("Seats must be an integer")
    .min(1, "Must add at least 1 seat"),
});

export async function book(req, res, next) {
  try {
    const { event_id: eventId, tickets } = parseSchema(bookSchema, req.body);
    const booking = await bookTickets({
      userId: req.user.id,
      eventId,
      tickets,
    });
    return res.status(201).json({ booking });
  } catch (err) {
    return next(err);
  }
}

export async function addSeats(req, res, next) {
  try {
    const { event_id: eventId, seats } = parseSchema(addSeatsSchema, req.body);
    const event = await addSeatsToEvent({ eventId, seats });
    return res.status(200).json({ event });
  } catch (err) {
    return next(err);
  }
}

export async function myBookings(req, res, next) {
  try {
    const bookings = await getUserBookings(req.user.id);
    return res.json({ bookings });
  } catch (err) {
    return next(err);
  }
}

export async function cancelBooking(req, res, next) {
  try {
    const booking = await cancelUserBooking({
      bookingId: req.params.id,
      userId: req.user.id,
      role: req.user.role,
    });
    return res.json({ booking });
  } catch (err) {
    return next(err);
  }
}
