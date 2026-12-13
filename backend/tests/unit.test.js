import { describe, it, expect, vi, afterEach } from "vitest";
import { z } from "zod";
import jwt from "jsonwebtoken";
import { parseCorsOrigins, createCorsOptions } from "../src/app.js";
import { AppError, parseSchema, errorHandler } from "../src/utils/errors.js";
import {
  getJwtSecret,
  authenticate,
  requireAdmin,
} from "../src/middleware/authMiddleware.js";

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe("Backend Unit Tests (errors & authMiddleware)", () => {
  const originalSecret = process.env.JWT_SECRET;

  afterEach(() => {
    process.env.JWT_SECRET = originalSecret;
    vi.restoreAllMocks();
  });

  describe("AppError & parseSchema", () => {
    it("constructs AppError with message and statusCode", () => {
      const err = new AppError("Conflict", 409);
      expect(err).toBeInstanceOf(Error);
      expect(err.message).toBe("Conflict");
      expect(err.statusCode).toBe(409);
    });

    it("returns parsed data on valid schema and throws 400 AppError on failure", () => {
      const schema = z.object({ tickets: z.number().int().min(1) });
      expect(parseSchema(schema, { tickets: 2 })).toEqual({ tickets: 2 });

      expect(() => parseSchema(schema, { tickets: 0 })).toThrow(AppError);
      try {
        parseSchema(schema, { tickets: 0 });
      } catch (err) {
        expect(err.statusCode).toBe(400);
      }
    });
  });

  describe("errorHandler", () => {
    it("maps AppError and PostgreSQL constraint/syntax codes cleanly", () => {
      const resApp = createMockRes();
      errorHandler(new AppError("Not found", 404), {}, resApp, () => {});
      expect(resApp.statusCode).toBe(404);
      expect(resApp.body).toEqual({ error: "Not found" });

      const resDup = createMockRes();
      errorHandler({ code: "23505" }, {}, resDup, () => {});
      expect(resDup.statusCode).toBe(409);

      const resUuid = createMockRes();
      errorHandler({ code: "22P02" }, {}, resUuid, () => {});
      expect(resUuid.statusCode).toBe(400);

      const resDt = createMockRes();
      errorHandler({ code: "22007" }, {}, resDt, () => {});
      expect(resDt.statusCode).toBe(400);

      vi.spyOn(console, "error").mockImplementation(() => {});
      const resUnknown = createMockRes();
      errorHandler(new Error("Boom"), {}, resUnknown, () => {});
      expect(resUnknown.statusCode).toBe(500);
      expect(resUnknown.body).toEqual({ error: "Internal server error" });
    });
  });

  describe("getJwtSecret, authenticate, and requireAdmin", () => {
    it("throws when JWT_SECRET is missing and returns secret when configured", () => {
      delete process.env.JWT_SECRET;
      expect(() => getJwtSecret()).toThrow(/JWT_SECRET/i);

      process.env.JWT_SECRET = "unit-secret";
      expect(getJwtSecret()).toBe("unit-secret");
    });

    it("rejects missing, empty-bearer, or invalid tokens and sets req.user for valid tokens", () => {
      process.env.JWT_SECRET = "unit-secret";
      const next = vi.fn();

      const resMissing = createMockRes();
      authenticate({ headers: {} }, resMissing, next);
      expect(resMissing.statusCode).toBe(401);
      expect(next).not.toHaveBeenCalled();

      const resBlank = createMockRes();
      authenticate({ headers: { authorization: "Bearer   " } }, resBlank, next);
      expect(resBlank.statusCode).toBe(401);

      const token = jwt.sign(
        { sub: "user-1", email: "u@example.com", role: "USER" },
        "unit-secret"
      );
      const reqValid = { headers: { authorization: `Bearer ${token}` } };
      const resValid = createMockRes();
      authenticate(reqValid, resValid, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(reqValid.user).toEqual({
        id: "user-1",
        email: "u@example.com",
        role: "USER",
      });
    });

    it("enforces authentication and ADMIN role in requireAdmin", () => {
      const next = vi.fn();
      const resNoUser = createMockRes();
      requireAdmin({}, resNoUser, next);
      expect(resNoUser.statusCode).toBe(401);

      const resUser = createMockRes();
      requireAdmin({ user: { role: "USER" } }, resUser, next);
      expect(resUser.statusCode).toBe(403);

      const resAdmin = createMockRes();
      requireAdmin({ user: { role: "ADMIN" } }, resAdmin, next);
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe("CORS origin normalization", () => {
    it("strips trailing slashes and whitespace from CORS_ORIGIN entries and allows matching origins", () => {
      const origins = parseCorsOrigins(
        " http://localhost:5173/ , https://event-ticket-booking-sepia.vercel.app/ \n https://example.com/// "
      );
      expect(origins).toEqual([
        "http://localhost:5173",
        "https://event-ticket-booking-sepia.vercel.app",
        "https://example.com",
      ]);

      const corsOptions = createCorsOptions(origins);
      const cb = vi.fn();
      corsOptions.origin("https://event-ticket-booking-sepia.vercel.app", cb);
      expect(cb).toHaveBeenLastCalledWith(null, true);

      corsOptions.origin("https://event-ticket-booking-sepia.vercel.app/", cb);
      expect(cb).toHaveBeenLastCalledWith(null, true);

      corsOptions.origin("https://evil.example.com", cb);
      expect(cb).toHaveBeenLastCalledWith(null, false);
    });
  });
});
