import { describe, it, expect, vi, afterEach } from "vitest";
import {
  isValidEmail,
  validateAuthForm,
  validateFilterForm,
  validateEventForm,
  validatePositiveWholeNumber,
} from "./validation.js";
import {
  getCategoryBannerUrl,
  formatDuration,
  formatCurrency,
  formatEventDate,
  isEventStarted,
  getBookableMinPrice,
} from "./format.js";
import {
  THEME_STORAGE_KEY,
  normalizeTheme,
  loadStoredTheme,
  applyTheme,
} from "./theme.js";
import { getDefaultApiBaseUrl, buildApiUrl, apiRequest } from "../api/client.js";

describe("Frontend Utilities & API Client Unit Tests", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  describe("validation.js", () => {
    it("validates email, auth forms, filter bounds, event forms, and whole numbers", () => {
      expect(isValidEmail("user@example.com")).toBe(true);
      expect(isValidEmail("invalid-email")).toBe(false);

      expect(
        validateAuthForm({ mode: "login", email: "bad", password: "" })
      ).toEqual({
        email: "Enter a valid email address.",
        password: "Password is required.",
      });
      expect(
        validateAuthForm({
          mode: "register",
          name: " ",
          email: "a@b.com",
          password: "123",
        })
      ).toEqual({
        name: "Full name is required.",
        password: "Password must be at least 6 characters.",
      });
      expect(
        validateAuthForm({
          mode: "register",
          name: "Alice",
          email: "a@b.com",
          password: "Password1!",
        })
      ).toEqual({});

      expect(
        validateFilterForm({
          fromDate: "2026-12-20T10:00",
          toDate: "2026-12-19T10:00",
          minPrice: "500",
          maxPrice: "100",
        })
      ).toEqual({
        maxPrice: "Max price must be at least Min price.",
        toDate: "To date must be after From date.",
      });

      const badEventErrors = validateEventForm({
        name: "",
        event_code: "",
        category: "",
        venue: "",
        date_time: "bad",
        ticket_price: "-5",
        seats_available: "2.5",
        image_url: "ftp://invalid",
        organizer: "A".repeat(121),
        duration_minutes: "0",
      });
      expect(Object.keys(badEventErrors)).toHaveLength(10);

      expect(validatePositiveWholeNumber(0, "Tickets", 5)).toBe(
        "Tickets must be a whole number of at least 1."
      );
      expect(validatePositiveWholeNumber(1.5, "Tickets", 5)).toBe(
        "Tickets must be a whole number of at least 1."
      );
      expect(validatePositiveWholeNumber(6, "Tickets", 5)).toBe(
        "Only 5 seat(s) available."
      );
      expect(validatePositiveWholeNumber(3, "Tickets", 5)).toBe("");
    });
  });

  describe("format.js", () => {
    it("formats banners, durations, INR currency, dates, started status, and min bookable price", () => {
      expect(getCategoryBannerUrl("Concert", "")).toBe("/banners/concert.svg");
      expect(getCategoryBannerUrl("Other", "https://cdn.test/b.png")).toBe(
        "https://cdn.test/b.png"
      );
      expect(getCategoryBannerUrl("Unknown", "")).toBe("/banners/default.svg");

      expect(formatDuration(0)).toBe("—");
      expect(formatDuration(45)).toBe("45m");
      expect(formatDuration(120)).toBe("2h");
      expect(formatDuration(150)).toBe("2h 30m");

      expect(formatCurrency(1299)).toBe("₹1,299.00");
      expect(formatEventDate("2026-12-25T14:30:00.000Z")).toContain("2026");

      expect(isEventStarted(new Date(Date.now() - 60000).toISOString())).toBe(true);
      expect(isEventStarted(new Date(Date.now() + 60000).toISOString())).toBe(
        false
      );

      expect(getBookableMinPrice([])).toBeNull();
      expect(
        getBookableMinPrice([
          {
            date_time: new Date(Date.now() + 60000).toISOString(),
            seats_available: 0,
            ticket_price: 99,
          },
          {
            date_time: new Date(Date.now() + 60000).toISOString(),
            seats_available: 10,
            ticket_price: 499,
          },
        ])
      ).toBe(499);
    });
  });

  describe("theme.js", () => {
    it("normalizes, loads, and applies light/dark themes cleanly", () => {
      expect(normalizeTheme("dark")).toBe("dark");
      expect(normalizeTheme("sepia")).toBe("light");
      expect(loadStoredTheme()).toBe("light");

      applyTheme("dark");
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
      expect(document.documentElement.dataset.theme).toBe("dark");
      expect(document.documentElement.classList.contains("dark")).toBe(true);
      expect(loadStoredTheme()).toBe("dark");
    });
  });

  describe("client.js", () => {
    it("resolves API base URLs and handles JSON/non-JSON API error responses", async () => {
      expect(getDefaultApiBaseUrl({ VITE_API_BASE_URL: "https://api.test/" })).toBe(
        "https://api.test/"
      );
      expect(buildApiUrl("api/events", "https://api.test/")).toBe(
        "https://api.test/api/events"
      );

      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ error: "Invalid request" }),
      });
      await expect(apiRequest("/api/events")).rejects.toThrow("Invalid request");

      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
        ok: false,
        status: 502,
        json: async () => {
          throw new Error("bad json");
        },
      });
      await expect(apiRequest("/api/events")).rejects.toThrow(
        "Request failed with status 502"
      );
    });
  });
});
