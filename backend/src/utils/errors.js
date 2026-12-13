/**
 * Application-level HTTP error with an associated status code.
 */
export class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

/**
 * Validates data against a Zod schema and throws a 400 AppError on failure.
 */
export function parseSchema(schema, data) {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new AppError(
      parsed.error.issues[0]?.message || "Invalid request payload",
      400
    );
  }
  return parsed.data;
}

/**
 * Express error-handling middleware mapping AppError and PG codes to HTTP responses.
 */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }
  if (err?.code === "23505") {
    return res.status(409).json({ error: "Resource already exists" });
  }
  if (err?.code === "22P02") {
    return res.status(400).json({ error: "Invalid identifier format" });
  }
  if (err?.code === "22007") {
    return res.status(400).json({ error: "Invalid date or timestamp format" });
  }
  console.error("Unhandled error:", err);
  return res.status(500).json({ error: "Internal server error" });
}
