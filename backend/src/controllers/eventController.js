import { z } from "zod";
import {
  createEvent,
  deleteEvent,
  getEventById,
  listEvents,
  searchEvents,
  updateEvent,
} from "../services/eventService.js";
import { parseSchema } from "../utils/errors.js";

const eventBodySchema = z.object({
  event_code: z.string().trim().min(1, "Event code is required"),
  name: z.string().trim().min(1, "Event name is required"),
  venue: z.string().trim().min(1, "Venue is required"),
  category: z.string().trim().min(1, "Category is required"),
  date_time: z.string().datetime({ offset: true, message: "Valid ISO date_time is required" }).or(
    z.coerce.date().transform((d) => d.toISOString())
  ),
  ticket_price: z.coerce.number().min(0, "Ticket price must be non-negative"),
  seats_available: z.coerce
    .number()
    .int("Seats available must be an integer")
    .min(0, "Seats available cannot be negative"),
  description: z.string().trim().optional(),
  image_url: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z
      .string()
      .trim()
      .refine(
        (v) => v.startsWith("/") || /^https?:\/\//i.test(v),
        "Image URL must be an http(s) URL or relative path"
      )
      .nullable()
      .optional()
  ),
  organizer: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.string().trim().min(1).max(120, "Organizer name cannot exceed 120 characters").optional()
  ),
  duration_minutes: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.coerce
      .number()
      .int("Duration must be an integer")
      .min(1, "Duration must be at least 1 minute")
      .optional()
  ),
});

const updateEventSchema = eventBodySchema
  .partial()
  .refine((val) => Object.keys(val).length > 0, {
    message: "At least one field must be provided for update",
  });

export const DEFAULT_EVENTS_PAGE_SIZE = 50;
export const MAX_EVENTS_PAGE_SIZE = 500;

function paginatedInt(label, defaultValue, maxValue) {
  return z.preprocess(
    (v) => (v === "" || v === undefined || v === null ? undefined : v),
    z.coerce
      .number({ invalid_type_error: `${label} must be a whole number` })
      .int(`${label} must be a whole number`)
      .min(1, `${label} must be at least 1`)
      .max(maxValue, `${label} cannot exceed ${maxValue}`)
      .default(defaultValue)
  );
}

const paginationQuerySchema = z.object({
  page: paginatedInt("Page", 1, 100000),
  limit: paginatedInt("Limit", DEFAULT_EVENTS_PAGE_SIZE, MAX_EVENTS_PAGE_SIZE),
});

const listQuerySchema = paginationQuerySchema.extend({
  includePast: z.enum(["true", "false"]).optional(),
});

function optionalDateQuery(label) {
  return z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z
      .string()
      .trim()
      .refine((v) => !Number.isNaN(new Date(v).getTime()), {
        message: `${label} must be a valid date`,
      })
      .transform((v) => new Date(v).toISOString())
      .optional()
  );
}

function shouldIncludePast(req, includePast) {
  return req.user?.role === "ADMIN" && includePast === "true";
}

const searchQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().optional(),
  name: z.string().trim().optional(),
  category: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  from: optionalDateQuery("From date"),
  to: optionalDateQuery("To date"),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  includePast: z.enum(["true", "false"]).optional(),
});

export async function addEvent(req, res, next) {
  try {
    const data = parseSchema(eventBodySchema, req.body);
    const event = await createEvent(data);
    return res.status(201).json({ event });
  } catch (err) {
    return next(err);
  }
}

export async function getAllEvents(req, res, next) {
  try {
    const { page, limit, includePast } = parseSchema(
      listQuerySchema,
      req.query
    );
    const allowPast = shouldIncludePast(req, includePast);
    const result = await listEvents({
      includePast: allowPast,
      page,
      limit,
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function searchAllEvents(req, res, next) {
  try {
    const { page, limit, includePast, ...filters } = parseSchema(
      searchQuerySchema,
      req.query
    );
    const allowPast = shouldIncludePast(req, includePast);
    const result = await searchEvents(
      { ...filters, includePast: allowPast },
      { page, limit }
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getEvent(req, res, next) {
  try {
    const event = await getEventById(req.params.id);
    return res.json({ event });
  } catch (err) {
    return next(err);
  }
}

export async function editEvent(req, res, next) {
  try {
    const updates = parseSchema(updateEventSchema, req.body);
    const event = await updateEvent(req.params.id, updates);
    return res.json({ event });
  } catch (err) {
    return next(err);
  }
}

export async function removeEvent(req, res, next) {
  try {
    const event = await deleteEvent(req.params.id);
    return res.json({ message: "Event deleted", event });
  } catch (err) {
    return next(err);
  }
}
