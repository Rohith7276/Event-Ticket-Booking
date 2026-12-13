import { z } from "zod";
import {
  addSeatsToEvent,
  bookTickets,
  cancelUserBooking,
  getUserBookings,
} from "../services/bookingService.js";
import { parseSchema } from "../utils/errors.js";

function positiveWholeNumber(fieldLabel) {
  return z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() !== "" ? Number(value) : value,
    z
      .number({ invalid_type_error: `${fieldLabel} must be a whole number` })
      .int(`${fieldLabel} must be a whole number`)
      .min(1, `${fieldLabel} must be at least 1`)
  );
}

const bookSchema = z.object({
  event_id: z.string().uuid("Valid event_id is required"),
  tickets: positiveWholeNumber("Tickets"),
});

const addSeatsSchema = z.object({
  event_id: z.string().uuid("Valid event_id is required"),
  seats: positiveWholeNumber("Seats"),
});

export async function book(req, res, next) {
  try {
    const { event_id: eventId, tickets } = parseSchema(bookSchema, {
      event_id: req.params.id ?? req.body?.event_id,
      tickets: req.body?.tickets,
    });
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
    const { event_id: eventId, seats } = parseSchema(addSeatsSchema, {
      event_id: req.params.id ?? req.body?.event_id,
      seats: req.body?.seats,
    });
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
    });
    return res.json({ booking });
  } catch (err) {
    return next(err);
  }
}
