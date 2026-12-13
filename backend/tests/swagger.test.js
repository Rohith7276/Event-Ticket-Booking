import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Swagger API Documentation", () => {
  it("serves OpenAPI 3.0 specification at GET /api/docs.json", async () => {
    const res = await request(app).get("/api/docs.json");

    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe("3.0.3");
    expect(res.body.info?.title).toBe("Event Ticket Booking System API");
    expect(res.body.paths["/api/events"]).toBeTruthy();
    expect(res.body.paths["/api/events/search"]).toBeTruthy();
    expect(res.body.paths["/api/auth/login"]).toBeTruthy();
    expect(res.body.paths["/api/bookings/me"]).toBeTruthy();
  });

  it("serves Swagger UI HTML at GET /api/docs/", async () => {
    const res = await request(app).get("/api/docs/");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/text\/html/i);
    expect(res.text).toContain("Event Ticket Booking API Docs");
    expect(res.text).toContain("swagger-ui");
  });

  it("redirects GET /api-docs to /api/docs", async () => {
    const res = await request(app).get("/api-docs");

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/api/docs");
  });
});
