import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import App from "./App.jsx";
import { buildApiUrl } from "./api/client.js";

function mockJsonResponse(data, ok = true, status = 200) {
  return Promise.resolve({
    ok,
    status,
    json: () => Promise.resolve(data),
  });
}

describe("Ticket Booking System Frontend", () => {
  const sampleEvents = [
    {
      id: "evt-1",
      event_code: "EVT-101",
      name: "Tech Summit 2026",
      venue: "Grand Hall",
      category: "Conference",
      date_time: "2026-12-20T18:00:00.000Z",
      ticket_price: "50.00",
      seats_available: 12,
    },
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("builds API URLs using optional base URL without double slashes", () => {
    expect(buildApiUrl("/api/events", "https://event-ticket-booking-sepia.vercel.app/")).toBe(
      "https://event-ticket-booking-sepia.vercel.app/api/events"
    );
    expect(buildApiUrl("/api/events", "")).toBe("/api/events");
  });

  it("renders events dashboard and filters via /api/events/search", async () => {
    const fetchMock = vi.fn((url) => {
      if (url.includes("/api/events/search")) {
        return mockJsonResponse({ events: [] });
      }
      if (url.includes("/api/events")) {
        return mockJsonResponse({ events: sampleEvents });
      }
      return mockJsonResponse({});
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(await screen.findByText("Tech Summit 2026")).toBeInTheDocument();
    expect(screen.getByText(/EVT-101/)).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/search events/i);
    fireEvent.change(searchInput, { target: { value: "Jazz" } });
    fireEvent.submit(searchInput.closest("form"));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/events/search?q=Jazz"),
        expect.any(Object)
      );
    });
  });

  it("allows login, booking tickets, and viewing/cancelling in My Bookings", async () => {
    let bookings = [
      {
        id: "bk-1",
        event_id: "evt-1",
        event_code: "EVT-101",
        event_name: "Tech Summit 2026",
        venue: "Grand Hall",
        category: "Conference",
        date_time: "2026-12-20T18:00:00.000Z",
        tickets: 2,
        total_price: "100.00",
        status: "CONFIRMED",
        booked_at: "2026-12-11T10:00:00.000Z",
      },
    ];

    const fetchMock = vi.fn((url, options = {}) => {
      if (url.includes("/api/events")) {
        return mockJsonResponse({ events: sampleEvents });
      }
      if (url.includes("/api/auth/login")) {
        return mockJsonResponse({
          token: "jwt-token-user",
          user: { id: "u-1", name: "Alice", email: "alice@example.com", role: "USER" },
        });
      }
      if (url.endsWith("/api/book") && options.method === "POST") {
        return mockJsonResponse({ booking: bookings[0] }, true, 201);
      }
      if (url.includes("/api/bookings/me")) {
        return mockJsonResponse({ bookings });
      }
      if (url.includes("/api/bookings/bk-1/cancel") && options.method === "POST") {
        bookings = [{ ...bookings[0], status: "CANCELLED" }];
        return mockJsonResponse({ booking: bookings[0] });
      }
      return mockJsonResponse({});
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);
    await screen.findByText("Tech Summit 2026");

    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "alice@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^login$/i }));

    expect(await screen.findByText(/Alice/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /book tickets/i }));
    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /my bookings/i }));
    expect(await screen.findByText("CONFIRMED")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /cancel booking/i }));
    expect(await screen.findByText("CANCELLED")).toBeInTheDocument();
  });

  it("shows Admin Panel for ADMIN users to create events and add seats", async () => {
    const fetchMock = vi.fn((url, options = {}) => {
      if (url.includes("/api/events") && (!options.method || options.method === "GET")) {
        return mockJsonResponse({ events: sampleEvents });
      }
      if (url.includes("/api/auth/login")) {
        return mockJsonResponse({
          token: "jwt-token-admin",
          user: { id: "a-1", name: "Admin", email: "admin@example.com", role: "ADMIN" },
        });
      }
      if (url.includes("/api/events") && options.method === "POST") {
        return mockJsonResponse(
          {
            event: {
              id: "evt-2",
              event_code: "EVT-202",
              name: "Indie Fest",
              venue: "Open Ground",
              category: "Music",
              date_time: "2026-12-30T19:00:00.000Z",
              ticket_price: "30.00",
              seats_available: 50,
            },
          },
          true,
          201
        );
      }
      if (url.includes("/api/add-seats") && options.method === "POST") {
        return mockJsonResponse({
          event: { ...sampleEvents[0], seats_available: 22 },
        });
      }
      return mockJsonResponse({});
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);
    await screen.findByText("Tech Summit 2026");

    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "admin@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^login$/i }));

    const adminTab = await screen.findByRole("button", { name: /admin panel/i });
    fireEvent.click(adminTab);

    expect(screen.getByRole("heading", { name: /create new event/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /add seats to event/i })).toBeInTheDocument();
  });
});
