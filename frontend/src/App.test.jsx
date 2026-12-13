import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import toast from "react-hot-toast";
import App from "./App.jsx";
import EventsDashboard from "./components/EventsDashboard.jsx";
import HomePage from "./components/HomePage.jsx";
import { buildApiUrl, getDefaultApiBaseUrl } from "./api/client.js";
import {
  formatCurrency,
  formatDuration,
  formatEventDate,
  getCategoryBannerUrl,
} from "./utils/format.js";
import { THEME_STORAGE_KEY, normalizeTheme } from "./utils/theme.js";

function mockJsonResponse(data, ok = true, status = 200) {
  return Promise.resolve({
    ok,
    status,
    json: () => Promise.resolve(data),
  });
}

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

describe("Ticket Booking System Frontend", () => {
  const sampleEvents = [
    {
      id: "evt-1",
      event_code: "EVT-101",
      name: "Tech Summit",
      venue: "Grand Hall",
      category: "Conference",
      date_time: daysFromNow(7),
      ticket_price: "50.00",
      seats_available: 12,
      description: "Full-day summit with architecture tracks and workshops.",
      image_url: "/banners/conference.svg",
      organizer: "CloudBuilders India",
      duration_minutes: 150,
    },
    {
      id: "evt-2",
      event_code: "EVT-102",
      name: "Past Rock Show",
      venue: "Old Arena",
      category: "Music",
      date_time: daysFromNow(-1),
      ticket_price: "35.00",
      seats_available: 10,
    },
    {
      id: "evt-3",
      event_code: "EVT-103",
      name: "Sold Out Gala",
      venue: "Opera House",
      category: "Theatre",
      date_time: daysFromNow(10),
      ticket_price: "90.00",
      seats_available: 0,
    },
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
    window.history.pushState({}, "", "/");
  });

  it("builds API URLs cleanly and formats prices in INR and dates without seconds", () => {
    expect(
      buildApiUrl("/api/events", "https://event-ticket-booking-f9t6.onrender.com/")
    ).toBe("https://event-ticket-booking-f9t6.onrender.com/api/events");
    expect(buildApiUrl("/api/events", "")).toBe("/api/events");
    expect(
      getDefaultApiBaseUrl({
        VITE_API_BASE_URL: "https://event-ticket-booking-f9t6.onrender.com",
      })
    ).toBe("https://event-ticket-booking-f9t6.onrender.com");
    expect(formatCurrency(50)).toBe("₹50.00");
    expect(formatCurrency(1499)).toBe("₹1,499.00");
    expect(formatEventDate("2026-12-20T09:07:33")).toMatch(
      /Sun, Dec 20, 2026 • 9:07 AM/
    );
    expect(formatDuration(120)).toBe("2h");
    expect(formatDuration(150)).toBe("2h 30m");
    expect(formatDuration(45)).toBe("45m");
    expect(getCategoryBannerUrl("Concert")).toBe("/banners/concert.svg");
    expect(getCategoryBannerUrl("Conference")).toBe("/banners/conference.svg");
    expect(getCategoryBannerUrl("Sports")).toBe("/banners/sports.svg");
    expect(getCategoryBannerUrl("Theatre")).toBe("/banners/theatre.svg");
    expect(getCategoryBannerUrl("Workshop")).toBe("/banners/default.svg");
    expect(
      getCategoryBannerUrl("Concert", "https://example.com/custom.jpg")
    ).toBe("https://example.com/custom.jpg");
  });

  it("prompts unauthenticated visitors to sign in or register before accessing protected events", () => {
    const fetchMock = vi.fn(() => mockJsonResponse({ events: [] }));
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(
      screen.getByRole("heading", { name: /event ticket booking/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/browse upcoming events & book seats in real time/i)
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText(/event ticket booking logo/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /^sign in$/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /^create account$/i })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("supports only dark and light themes with toggle and localStorage persistence", () => {
    expect(normalizeTheme("dark")).toBe("dark");
    expect(normalizeTheme("light")).toBe("light");
    expect(normalizeTheme("system")).toBe("light");
    expect(normalizeTheme("auto")).toBe("light");
    expect(normalizeTheme(null)).toBe("light");

    localStorage.setItem(THEME_STORAGE_KEY, "system");
    vi.stubGlobal("fetch", vi.fn(() => mockJsonResponse({ events: [] })));

    const { unmount } = render(<App />);

    const themeBtn = screen.getByRole("button", { name: /switch to dark theme/i });
    expect(themeBtn.textContent?.trim()).toBe("");
    expect(screen.queryByText(/^light$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^dark$/i)).not.toBeInTheDocument();
    expect(screen.getByTestId("theme-icon-sun")).toBeInTheDocument();
    expect(screen.queryByTestId("theme-icon-moon")).not.toBeInTheDocument();
    expect(themeBtn).toHaveAttribute("aria-pressed", "false");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    fireEvent.click(themeBtn);

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    const moonIcon = screen.getByTestId("theme-icon-moon");
    expect(moonIcon).toBeInTheDocument();
    expect(screen.queryByTestId("theme-icon-sun")).not.toBeInTheDocument();
    expect(themeBtn).toHaveAttribute("aria-pressed", "true");
    expect(gsap.getTweensOf(moonIcon.parentElement).length).toBeGreaterThan(0);

    unmount();
    render(<App />);

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(screen.getByTestId("theme-icon-moon")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /switch to light theme/i }));
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(screen.getByTestId("theme-icon-sun")).toBeInTheDocument();
    expect(screen.queryByTestId("theme-icon-moon")).not.toBeInTheDocument();
  });

  it("renders 3-zone navbar, Home landing route, Events catalog route, sold-out card state, and My Bookings cancel", async () => {
    let bookings = [
      {
        id: "bk-1",
        event_id: "evt-1",
        event_code: "EVT-101",
        event_name: "Tech Summit",
        venue: "Grand Hall",
        category: "Conference",
        date_time: daysFromNow(7),
        tickets: 2,
        total_price: "100.00",
        status: "CONFIRMED",
        booked_at: daysFromNow(-1),
      },
      {
        id: "bk-past",
        event_id: "evt-2",
        event_code: "EVT-102",
        event_name: "Past Rock Show",
        venue: "Old Arena",
        category: "Music",
        date_time: daysFromNow(-1),
        tickets: 1,
        total_price: "35.00",
        status: "CONFIRMED",
        booked_at: daysFromNow(-3),
      },
    ];

    const fetchMock = vi.fn((url, options = {}) => {
      if (url.includes("/api/auth/login")) {
        return mockJsonResponse({
          token: "jwt-token-user",
          user: { id: "u-1", name: "Alice", email: "alice@example.com", role: "USER" },
        });
      }
      if (url.includes("/api/events/search")) {
        return mockJsonResponse({ events: [sampleEvents[0]] });
      }
      if (url.includes("/api/events/evt-1/book") && options.method === "POST") {
        return mockJsonResponse({ booking: bookings[0] }, true, 201);
      }
      if (url.includes("/api/events")) {
        return mockJsonResponse({ events: sampleEvents });
      }
      if (url.includes("/api/bookings/me")) {
        return mockJsonResponse({ bookings });
      }
      if (url.includes("/api/bookings/bk-1/cancel") && options.method === "POST") {
        bookings = [{ ...bookings[0], status: "CANCELLED" }, bookings[1]];
        return mockJsonResponse({ booking: bookings[0] });
      }
      return mockJsonResponse({});
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "alice@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in/i }));

    expect(await screen.findByText(/live experiences, booked in seconds\./i)).toBeInTheDocument();
    expect(screen.getByText(/real-time seat locking active/i)).toBeInTheDocument();
    expect(screen.getByText(/next event starting soon/i)).toBeInTheDocument();
    expect(screen.getByText(/01\s*\/\s*featured upcoming events/i)).toBeInTheDocument();
    expect(screen.getByText(/02\s*\/\s*how it works/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /home/i })).toBeInTheDocument();
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.queryByText(/^USER$/)).not.toBeInTheDocument();

    expect(
      await screen.findByRole("heading", { name: "Tech Summit" })
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /02\. instant seat lock/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /03\. instant digital pass/i })).toBeInTheDocument();
    expect(screen.getByText(/^days$/i)).toBeInTheDocument();
    expect(screen.getByText(/^hrs$/i)).toBeInTheDocument();
    expect(screen.getByText(/^mins$/i)).toBeInTheDocument();
    expect(screen.getByText(/^secs$/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /quick book pass/i })).toBeEnabled();
    expect(screen.getByText(/01\s*•\s*EVT-101/)).toBeInTheDocument();
    const heroCounters = document.querySelectorAll(".hero-counter");
    expect(heroCounters.length).toBe(3);
    await waitFor(() => {
      const howItWorksTriggers = ScrollTrigger.getAll().filter(
        (st) => st.vars?.start === "top 90%"
      );
      expect(howItWorksTriggers.length).toBeGreaterThan(0);
      const triggers = ScrollTrigger.getAll().filter(
        (st) =>
          st.vars?.start === "top 90%" &&
          typeof st.vars?.onEnter === "function" &&
          typeof st.vars?.onLeaveBack === "function"
      );
      expect(triggers.length).toBeGreaterThan(0);
      expect(
        triggers.every((st) => st.trigger?.classList?.contains("ticket-slot"))
      ).toBe(true);
    });
    const firstCard = document.querySelector(".event-card");
    expect(firstCard).not.toHaveClass("transition");
    expect(screen.getByRole("button", { name: /^book$/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /^sold out$/i })).toBeDisabled();
    expect(
      screen.queryByLabelText(/tickets for sold out gala/i)
    ).not.toBeInTheDocument();

    const scrollToSpy = vi.spyOn(window, "scrollTo");
    fireEvent.click(screen.getByRole("button", { name: /explore all events/i }));

    expect(await screen.findByRole("heading", { name: /browse events/i })).toBeInTheDocument();
    expect(screen.queryByText(/live experiences, booked in seconds\./i)).not.toBeInTheDocument();
    expect(scrollToSpy).toHaveBeenCalledWith(0, 0);

    await waitFor(() => {
      const eventTriggers = ScrollTrigger.getAll().filter(
        (st) =>
          st.vars?.start === "top 90%" &&
          st.vars?.end === "bottom 10%" &&
          typeof st.vars?.onEnter === "function" &&
          typeof st.vars?.onLeave === "function" &&
          typeof st.vars?.onEnterBack === "function" &&
          typeof st.vars?.onLeaveBack === "function" &&
          st.trigger?.classList?.contains("ticket-slot")
      );
      expect(eventTriggers.length).toBe(sampleEvents.length);
    });

    fireEvent.click(screen.getByRole("button", { name: /^concert$/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/events/search?category=Concert"),
        expect.any(Object)
      );
    });

    expect(screen.queryByPlaceholderText(/^venue$/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /filters/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/^venue$/i), {
      target: { value: "Grand Hall" },
    });
    fireEvent.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("venue=Grand+Hall"),
        expect.any(Object)
      );
    });

    const searchInput = screen.getByPlaceholderText(/search events/i);
    fireEvent.change(searchInput, { target: { value: "Summit" } });
    fireEvent.submit(searchInput.closest("form"));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/events/search?q=Summit"),
        expect.any(Object)
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /^book$/i }));
    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^my bookings$/i }));
    expect(await screen.findByText("Past Rock Show")).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole("button", { name: /^cancel booking$/i });
    expect(cancelButtons).toHaveLength(1);
    fireEvent.click(cancelButtons[0]);

    expect(await screen.findByText("CANCELLED")).toBeInTheDocument();
  });

  it("allows ADMIN users to create, update, delete events, and add seats via /api/events/:id/add-seats", async () => {
    let eventsList = [sampleEvents[0]];

    const fetchMock = vi.fn((url, options = {}) => {
      if (url.includes("/api/auth/login")) {
        return mockJsonResponse({
          token: "jwt-token-admin",
          user: { id: "a-1", name: "Admin", email: "admin@example.com", role: "ADMIN" },
        });
      }
      if (url.includes("/api/events/evt-1/add-seats") && options.method === "POST") {
        eventsList = [{ ...eventsList[0], seats_available: 22 }];
        return mockJsonResponse({ event: eventsList[0] });
      }
      if (url.includes("/api/events/evt-1") && options.method === "PUT") {
        eventsList = [{ ...eventsList[0], name: "Tech Summit Updated" }];
        return mockJsonResponse({ event: eventsList[0] });
      }
      if (url.includes("/api/events") && (!options.method || options.method === "GET")) {
        return mockJsonResponse({ events: eventsList });
      }
      return mockJsonResponse({});
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "admin@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in/i }));

    expect(await screen.findByRole("heading", { name: /create new event/i })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /add seats to event/i })
    ).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText(/event description/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/banner image url/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/organizer/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/duration \(minutes\)/i)).toBeInTheDocument();

    fireEvent.click(await screen.findByRole("button", { name: /^edit$/i }));
    const editNameInput = screen.getByLabelText(/edit event name/i);
    fireEvent.change(editNameInput, { target: { value: "Tech Summit Updated" } });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/events/evt-1"),
        expect.objectContaining({ method: "PUT" })
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /\+ add seats/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/events/evt-1/add-seats"),
        expect.objectContaining({ method: "POST" })
      );
    });
  });

  it("hides below-viewport EventsDashboard cards at frame 0 until scrolled to 90% viewport height", async () => {
    const originalGetRect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      if (this.classList?.contains("ticket-slot")) {
        const heading = this.querySelector("h3")?.textContent || "";
        if (heading.includes("Sold Out Gala")) {
          return {
            top: 900,
            bottom: 1120,
            left: 0,
            right: 300,
            width: 300,
            height: 220,
          };
        }
        return {
          top: 250,
          bottom: 470,
          left: 0,
          right: 300,
          width: 300,
          height: 220,
        };
      }
      return originalGetRect.call(this);
    };

    try {
      render(
        <EventsDashboard
          events={[sampleEvents[0], sampleEvents[2]]}
          loading={false}
          token="jwt-token-user"
          onSearch={vi.fn()}
          onResetSearch={vi.fn()}
          onBookingSuccess={vi.fn()}
        />
      );

      const cards = [...document.querySelectorAll(".event-card")];
      expect(cards).toHaveLength(2);
      expect(cards[1].style.opacity).toBe("0");

      await new Promise((resolve) => requestAnimationFrame(resolve));

      expect(cards[1].style.opacity).toBe("0");
    } finally {
      Element.prototype.getBoundingClientRect = originalGetRect;
    }
  });

  it("opens EventDetailsModal when clicking card details (not input/Book) and supports modal booking", async () => {
    const fetchMock = vi.fn((url, options = {}) => {
      if (url.includes("/api/events/evt-1/book") && options.method === "POST") {
        return mockJsonResponse(
          {
            booking: {
              id: "bk-modal-1",
              tickets: 2,
              total_price: "100.00",
              status: "CONFIRMED",
            },
          },
          true,
          201
        );
      }
      if (url.includes("/api/events/evt-1")) {
        return mockJsonResponse({
          event: {
            ...sampleEvents[0],
            seats_available: 10,
          },
        });
      }
      return mockJsonResponse({});
    });
    vi.stubGlobal("fetch", fetchMock);
    const onBookingSuccess = vi.fn();

    render(
      <EventsDashboard
        events={[sampleEvents[0], sampleEvents[2]]}
        loading={false}
        token="jwt-token-user"
        onSearch={vi.fn()}
        onResetSearch={vi.fn()}
        onBookingSuccess={onBookingSuccess}
      />
    );

    // Direct input interaction on the card must NOT open the details modal
    const cardQtyInput = screen.getByLabelText(/tickets for tech summit/i);
    fireEvent.click(cardQtyInput);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Clicking directly on the front ticket card must NOT open the details modal
    const slots = [...document.querySelectorAll(".ticket-slot")];
    fireEvent.click(screen.getByRole("heading", { name: "Tech Summit" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Hovering extends the showcase ticket stub, and clicking Details opens EventDetailsModal
    fireEvent.mouseEnter(slots[0]);
    const detailsBtn = await within(slots[0]).findByRole("button", {
      name: /details/i,
    });
    fireEvent.click(detailsBtn);

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(
      await within(dialog).findByText(/full-day summit with architecture tracks/i)
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/cloudbuilders india/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/2h 30m/i)).toBeInTheDocument();
    expect(
      within(dialog).getByRole("img", { name: /tech summit/i })
    ).toHaveAttribute("src", "/banners/conference.svg");

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/events/evt-1"),
        expect.any(Object)
      );
    });

    const modalQty = within(dialog).getByLabelText(/modal tickets for tech summit/i);
    fireEvent.change(modalQty, { target: { value: "2" } });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /book 2 ticket/i })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/events/evt-1/book"),
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ tickets: 2 }),
        })
      );
      expect(onBookingSuccess).toHaveBeenCalled();
    });

    fireEvent.click(within(dialog).getByRole("button", { name: /close/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Clicking Details in Sold Out showcase stub shows category-matched banner fallback and disabled booking CTA
    fireEvent.mouseLeave(slots[0]);
    fireEvent.mouseEnter(slots[1]);
    const soldOutDetailsBtn = await within(slots[1]).findByRole("button", {
      name: /details/i,
    });
    fireEvent.click(soldOutDetailsBtn);
    const soldOutDialog = await screen.findByRole("dialog");
    expect(
      within(soldOutDialog).getByRole("img", { name: /sold out gala/i })
    ).toHaveAttribute("src", "/banners/theatre.svg");
    const soldOutButtons = within(soldOutDialog).getAllByRole("button", {
      name: /^sold out$/i,
    });
    expect(soldOutButtons.every((btn) => btn.disabled)).toBe(true);
  });

  it("triggers GSAP card-to-spot arrangement animation when fetched event data finishes loading", async () => {
    const { rerender } = render(
      <EventsDashboard
        events={[]}
        loading={true}
        token="jwt-token-user"
        onSearch={vi.fn()}
        onResetSearch={vi.fn()}
        onBookingSuccess={vi.fn()}
      />
    );

    expect(document.querySelectorAll(".event-card")).toHaveLength(0);

    rerender(
      <EventsDashboard
        events={sampleEvents}
        loading={false}
        token="jwt-token-user"
        onSearch={vi.fn()}
        onResetSearch={vi.fn()}
        onBookingSuccess={vi.fn()}
      />
    );

    await new Promise((resolve) => requestAnimationFrame(resolve));

    const cards = [...document.querySelectorAll(".event-card")];
    expect(cards).toHaveLength(3);

    const firstCardTweens = gsap.getTweensOf(cards[0]);
    const thirdCardTweens = gsap.getTweensOf(cards[2]);
    expect(firstCardTweens.length).toBeGreaterThan(0);
    expect(thirdCardTweens.length).toBeGreaterThan(0);

    expect(firstCardTweens[0].vars).toMatchObject({
      y: 0,
      scale: 1,
      opacity: 1,
    });
    expect(firstCardTweens[0].vars.startAt?.y).toBeGreaterThan(0);
    expect(firstCardTweens[0].vars.startAt?.x ?? 0).toBe(0);
    expect(firstCardTweens[0].vars.startAt?.rotation ?? 0).toBe(0);
    expect(firstCardTweens[0].vars.startAt?.opacity).toBe(0);
    expect(thirdCardTweens[0].vars.startAt?.y).toBeGreaterThan(0);
  });

  it("debounces search input to fetch matching events automatically and avoids duplicate calls on submit", () => {
    vi.useFakeTimers();
    const onSearch = vi.fn();

    try {
      render(
        <EventsDashboard
          events={sampleEvents}
          loading={false}
          token="jwt-token-user"
          onSearch={onSearch}
          onResetSearch={vi.fn()}
          onBookingSuccess={vi.fn()}
        />
      );

      const searchInput = screen.getByPlaceholderText(/search events/i);

      fireEvent.change(searchInput, { target: { value: "S" } });
      vi.advanceTimersByTime(150);
      fireEvent.change(searchInput, { target: { value: "Su" } });
      vi.advanceTimersByTime(150);
      fireEvent.change(searchInput, { target: { value: "Sum" } });

      expect(onSearch).not.toHaveBeenCalled();

      vi.advanceTimersByTime(350);
      expect(onSearch).toHaveBeenCalledTimes(1);
      expect(onSearch).toHaveBeenCalledWith(
        expect.objectContaining({ q: "Sum" })
      );

      fireEvent.change(searchInput, { target: { value: "Summit" } });
      fireEvent.submit(searchInput.closest("form"));
      expect(onSearch).toHaveBeenCalledTimes(2);
      expect(onSearch).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: "Summit" })
      );

      vi.advanceTimersByTime(400);
      expect(onSearch).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps GSAP animations active even when OS prefers-reduced-motion is enabled and shows loading state on direct /events refresh", async () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn(() => ({
      matches: true,
      media: "(prefers-reduced-motion: reduce)",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    let resolveEvents;
    const pendingEvents = new Promise((resolve) => {
      resolveEvents = resolve;
    });

    try {
      localStorage.setItem("tb_token", "jwt-token-user");
      localStorage.setItem(
        "tb_user",
        JSON.stringify({
          id: "u-1",
          name: "Rohith",
          email: "rohith@example.com",
          role: "USER",
        })
      );
      window.history.pushState({}, "", "/events");
      vi.stubGlobal(
        "fetch",
        vi.fn(() => pendingEvents)
      );

      const fromToSpy = vi.spyOn(gsap, "fromTo");
      render(<App />);

      expect(screen.getByText(/loading upcoming events/i)).toBeInTheDocument();
      expect(
        screen.queryByText(/no matching upcoming events found/i)
      ).not.toBeInTheDocument();

      resolveEvents({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ events: sampleEvents }),
      });

      expect(
        await screen.findByRole("heading", { name: "Tech Summit" })
      ).toBeInTheDocument();

      const cards = [...document.querySelectorAll(".event-card")];
      expect(cards.length).toBe(sampleEvents.length);
      await waitFor(() => {
        const animatedCard = fromToSpy.mock.calls.some(([el]) => el === cards[0]);
        expect(animatedCard || gsap.getTweensOf(cards[0]).length > 0).toBe(true);
        expect(ScrollTrigger.getAll().length).toBeGreaterThan(0);
      });
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it("zooms and tilts ticket on hover and extends background showcase ticket once zoomed in", async () => {
    render(
      <EventsDashboard
        events={[sampleEvents[0]]}
        loading={false}
        token="jwt-token-user"
        onSearch={vi.fn()}
        onResetSearch={vi.fn()}
        onBookingSuccess={vi.fn()}
      />
    );

    const slot = document.querySelector(".ticket-slot");
    const tiltLayer = slot.querySelector(".ticket-tilt-layer");
    expect(tiltLayer).not.toBeNull();
    expect(tiltLayer).not.toHaveClass("ticket-zoomed-shadow");
    expect(document.querySelector(".ticket-showcase-stub")).toBeNull();

    fireEvent.mouseEnter(slot);
    fireEvent.mouseMove(slot, { clientX: 220, clientY: 60 });

    expect(tiltLayer).toHaveClass("ticket-zoomed-shadow");
    const zoomTweens = gsap.getTweensOf(tiltLayer);
    expect(zoomTweens.length).toBeGreaterThan(0);
    expect(zoomTweens.some((tw) => Number(tw.vars?.scale) > 1)).toBe(true);

    const css = readFileSync(path.resolve(process.cwd(), "src/index.css"), "utf8");
    expect(css).toMatch(/--shadow-ticket-zoom:/);
    expect(css).not.toMatch(/--shadow-ticket-zoom:[^;]*-\d+px/);
    expect(css).not.toMatch(/--shadow-ticket-zoom:[^;]*0\s+(?:2\d|3\d|4\d)px/);
    expect(css).toMatch(/--shadow-ticket-zoom:[^;]*\s[4-9]px/);
    expect(css).toMatch(/\.ticket-zoomed-shadow\s*\{[^}]*box-shadow:\s*var\(--shadow-ticket-zoom\)/s);

    await waitFor(() => {
      const stub = slot.querySelector(".ticket-showcase-stub");
      expect(stub).toBeInTheDocument();
      expect(stub).toHaveTextContent(/showcase pass/i);
      expect(stub).toHaveTextContent(/cloudbuilders india/i);
      expect(stub).toHaveTextContent(/2h 30m/i);
    });

    fireEvent.mouseLeave(slot);
    expect(tiltLayer).not.toHaveClass("ticket-zoomed-shadow");
    await waitFor(() => {
      expect(slot.querySelector(".ticket-showcase-stub")).toBeNull();
    });
  });

  it("styles scrollbar with brand crimson thumb, background-blended track, minimal roundness, and no arrows", () => {
    const css = readFileSync(path.resolve(process.cwd(), "src/index.css"), "utf8");

    expect(css).toMatch(/scrollbar-color:\s*var\(--accent\)\s+var\(--bg-page\)/);
    expect(css).toMatch(/::-webkit-scrollbar-track\s*\{[^}]*background:\s*transparent/s);
    expect(css).toMatch(/::-webkit-scrollbar-thumb\s*\{[^}]*background-color:\s*var\(--accent\)/s);
    expect(css).toMatch(/::-webkit-scrollbar-thumb\s*\{[^}]*border-radius:\s*[234]px/s);
    expect(css).toMatch(/::-webkit-scrollbar-button[^{]*\{[^}]*display:\s*none/s);
  });

  it("loads and applies Anton and Instrument Serif fonts across hero sections", () => {
    const html = readFileSync(path.resolve(process.cwd(), "index.html"), "utf8");
    const css = readFileSync(path.resolve(process.cwd(), "src/index.css"), "utf8");

    expect(html).toContain("family=Anton");
    expect(html).toContain("Instrument+Serif");
    expect(css).toMatch(/\.font-anton\s*\{[^}]*Anton/s);
    expect(css).toMatch(/\.font-instrument-serif\s*\{[^}]*Instrument Serif/s);
    expect(css).toMatch(/\.ad-heading\s*\{[^}]*Anton/s);
    expect(css).toMatch(/\.ad-price\s*\{[^}]*Instrument Serif/s);

    vi.stubGlobal("fetch", vi.fn(() => mockJsonResponse({ events: [] })));
    render(<App />);

    const heroHeadline = screen.getByRole("heading", {
      name: /discover concerts, conferences, sports, and live theatre/i,
    });
    const heroSubtitle = screen.getByText(/sign in or create an account to browse live upcoming events/i);
    expect(heroHeadline).toHaveClass("font-anton");
    expect(heroSubtitle).not.toHaveClass("font-instrument-serif");
  });

  it("preserves active category and search filters in Events tab after booking a ticket", async () => {
    const theatreEvent = {
      id: "evt-theatre-1",
      event_code: "EVT-TH-1",
      name: "Midnight Comedy Gala",
      venue: "Prithvi Theatre",
      category: "Theatre",
      date_time: daysFromNow(8),
      ticket_price: "399.00",
      seats_available: 60,
    };

    const allEvents = [sampleEvents[0], theatreEvent];

    const fetchMock = vi.fn((url, options = {}) => {
      if (url.includes("/api/events/evt-theatre-1/book") && options.method === "POST") {
        return mockJsonResponse(
          {
            booking: {
              id: "bk-th-1",
              tickets: 1,
              total_price: "399.00",
              status: "CONFIRMED",
            },
          },
          true,
          201
        );
      }
      if (url.includes("/api/events/search") && url.includes("category=Theatre")) {
        return mockJsonResponse({
          events: [{ ...theatreEvent, seats_available: 59 }],
        });
      }
      if (url.includes("/api/events")) {
        return mockJsonResponse({ events: allEvents });
      }
      if (url.includes("/api/bookings/me")) {
        return mockJsonResponse({ bookings: [] });
      }
      return mockJsonResponse({});
    });

    localStorage.setItem("tb_token", "jwt-token-user");
    localStorage.setItem(
      "tb_user",
      JSON.stringify({ id: "u-1", name: "Rohith", email: "r@example.com", role: "USER" })
    );
    window.history.pushState({}, "", "/events");
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Tech Summit" })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^theatre$/i }));

    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: "Tech Summit" })
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: "Midnight Comedy Gala" })
      ).toBeInTheDocument();
    });

    fetchMock.mockClear();
    fireEvent.click(screen.getByRole("button", { name: /^book$/i }));

    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/events/search?category=Theatre"),
        expect.any(Object)
      );
    });
    expect(
      screen.queryByRole("heading", { name: "Tech Summit" })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Midnight Comedy Gala" })
    ).toBeInTheDocument();
  });

  it("defines warm obsidian dark mode tokens, crimson radial hero glow, and sans-serif Home sub-headline", () => {
    const css = readFileSync(path.resolve(process.cwd(), "src/index.css"), "utf8");

    expect(css).toMatch(/--bg-canvas:\s*#0F0E0D/i);
    expect(css).toMatch(/--bg-surface:\s*#181715/i);
    expect(css).toMatch(/--bg-elevated:\s*#22201D/i);
    expect(css).toMatch(/--text-primary:\s*#F4F1EA/i);
    expect(css).toMatch(/--text-secondary:\s*#A8A29A/i);
    expect(css).toMatch(/--text-muted:\s*#757069/i);
    expect(css).toMatch(/--brand-primary:\s*#E03E3E/i);
    expect(css).toMatch(/--status-green:\s*#22A05B/i);
    expect(css).toMatch(/--border-accent:\s*rgba\(224,\s*62,\s*62,\s*0\.45\)/i);
    expect(css).toMatch(/--bg-nav:\s*rgba\(15,\s*14,\s*13,\s*0\.85\)/i);
    expect(css).toMatch(/\[data-theme="dark"\]\s+\.editorial-dot-bg\s*\{[^}]*radial-gradient\(circle at 75% 30%,\s*rgba\(224,\s*62,\s*62,\s*0\.08\)/s);

    render(
      <HomePage
        events={[sampleEvents[0]]}
        loading={false}
        token="jwt-token-user"
        onNavigate={vi.fn()}
        onBookingSuccess={vi.fn()}
      />
    );

    const subHeadline = screen.getByText(/instant seat locking, zero double-bookings/i);
    expect(subHeadline).not.toHaveClass("font-instrument-serif");
  });

  it("opens ProfilePage when clicking the user button in Navbar and displays account and booking summary", async () => {
    const bookings = [
      {
        id: "bk-prof-1",
        event_id: "evt-1",
        event_code: "EVT-101",
        event_name: "Tech Summit",
        venue: "Grand Hall",
        category: "Conference",
        date_time: daysFromNow(7),
        tickets: 2,
        total_price: "100.00",
        status: "CONFIRMED",
        booked_at: daysFromNow(-1),
      },
      {
        id: "bk-prof-2",
        event_id: "evt-3",
        event_code: "EVT-103",
        event_name: "Cancelled Expo",
        venue: "Side Hall",
        category: "Conference",
        date_time: daysFromNow(12),
        tickets: 1,
        total_price: "50.00",
        status: "CANCELLED",
        booked_at: daysFromNow(-2),
      },
    ];

    const fetchMock = vi.fn((url) => {
      if (url.includes("/api/auth/me")) {
        return mockJsonResponse({
          user: {
            id: "u-prof-1",
            name: "Rohith",
            email: "rohith@example.com",
            role: "USER",
            created_at: "2026-01-15T10:00:00.000Z",
          },
        });
      }
      if (url.includes("/api/bookings/me")) {
        return mockJsonResponse({ bookings });
      }
      if (url.includes("/api/events")) {
        return mockJsonResponse({ events: sampleEvents });
      }
      return mockJsonResponse({});
    });

    localStorage.setItem("tb_token", "jwt-token-user");
    localStorage.setItem(
      "tb_user",
      JSON.stringify({
        id: "u-prof-1",
        name: "Rohith",
        email: "rohith@example.com",
        role: "USER",
      })
    );
    window.history.pushState({}, "", "/");
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    const profileBtn = screen.getByRole("button", { name: /profile.*rohith/i });
    fireEvent.click(profileBtn);

    expect(window.location.pathname).toBe("/profile");
    expect(
      await screen.findByText(/01\s*\/\s*profile overview/i)
    ).toBeInTheDocument();
    expect(screen.getByText("rohith@example.com")).toBeInTheDocument();
    expect(await screen.findByText("₹100.00")).toBeInTheDocument();
    expect(screen.getByText(/02\s*\/\s*recent passes/i)).toBeInTheDocument();
    expect(screen.getByText(/03\s*\/\s*account & preferences/i)).toBeInTheDocument();
    expect(screen.getByText(/cancelled expo/i)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/me"),
      expect.any(Object)
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/bookings/me"),
      expect.any(Object)
    );
  });

  it("replays GSAP arrival animations on cards and route panels when clicking the theme button", async () => {
    localStorage.setItem("tb_token", "jwt-token-user");
    localStorage.setItem(
      "tb_user",
      JSON.stringify({
        id: "u-1",
        name: "Rohith",
        email: "rohith@example.com",
        role: "USER",
      })
    );
    window.history.pushState({}, "", "/events");
    vi.stubGlobal(
      "fetch",
      vi.fn(() => mockJsonResponse({ events: sampleEvents }))
    );

    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Tech Summit" })
    ).toBeInTheDocument();

    const fromToSpy = vi.spyOn(gsap, "fromTo");
    fromToSpy.mockClear();

    fireEvent.click(screen.getByRole("button", { name: /switch to dark theme/i }));

    await waitFor(() => {
      const animatedTargets = fromToSpy.mock.calls.map(([target]) => target);
      const animatedEventCard = animatedTargets.some(
        (el) => el?.classList?.contains("event-card")
      );
      expect(animatedEventCard).toBe(true);
    });
  });

  it("uses react-hot-toast Toaster and toast notifications for booking, auth, and cancellation feedback", async () => {
    const successSpy = vi.spyOn(toast, "success");
    const errorSpy = vi.spyOn(toast, "error");

    const fetchMock = vi.fn((url, options = {}) => {
      if (url.includes("/api/auth/login")) {
        const body = JSON.parse(options.body || "{}");
        if (body.password === "wrong") {
          return mockJsonResponse({ error: "Invalid credentials" }, false, 401);
        }
        return mockJsonResponse({
          token: "jwt-token-user",
          user: {
            id: "u-1",
            name: "Rohith",
            email: "rohith@example.com",
            role: "USER",
          },
        });
      }
      if (url.includes("/api/events/evt-1/book") && options.method === "POST") {
        return mockJsonResponse({
          booking: { id: "bk-1", tickets: 1, total_price: "50.00" },
        });
      }
      if (url.includes("/api/bookings/bk-1/cancel") && options.method === "POST") {
        return mockJsonResponse({ booking: { id: "bk-1", status: "CANCELLED" } });
      }
      if (url.includes("/api/events")) {
        return mockJsonResponse({ events: [sampleEvents[0]] });
      }
      if (url.includes("/api/bookings/me")) {
        return mockJsonResponse({
          bookings: [
            {
              id: "bk-1",
              event_id: "evt-1",
              event_name: "Tech Summit",
              event_code: "EVT-101",
              venue: "Grand Hall",
              date_time: daysFromNow(7),
              tickets: 1,
              total_price: "50.00",
              status: "CONFIRMED",
            },
          ],
        });
      }
      return mockJsonResponse({});
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "rohith@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "wrong" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in/i }));

    await waitFor(() => {
      expect(errorSpy).toHaveBeenCalledWith("Invalid credentials");
    });
    expect(await screen.findByText("Invalid credentials")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in/i }));

    await waitFor(() => {
      expect(successSpy).toHaveBeenCalled();
    });

    fireEvent.click(await screen.findByRole("button", { name: /^events$/i }));
    fireEvent.click(await screen.findByRole("button", { name: /^book$/i }));

    await waitFor(() => {
      expect(successSpy).toHaveBeenCalledWith(
        expect.stringMatching(/booking confirmed/i)
      );
    });
    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^my bookings$/i }));
    fireEvent.click(await screen.findByRole("button", { name: /^cancel booking$/i }));

    await waitFor(() => {
      expect(successSpy).toHaveBeenCalledWith(
        expect.stringMatching(/booking cancelled/i)
      );
    });
  });

  it("renders editorial AuthPage redesign, password toggle, demo fill, and GSAP tab-switch transitions", async () => {
    vi.stubGlobal("fetch", vi.fn(() => mockJsonResponse({ events: [] })));
    const fromToSpy = vi.spyOn(gsap, "fromTo");

    render(<App />);

    expect(screen.getByText(/instant digital pass/i)).toBeInTheDocument();
    expect(screen.getByText(/PASS-2026-VIP/i)).toBeInTheDocument();
    expect(
      screen.getByText(/front-row access, zero double-booking/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/atomic lock/i)).toBeInTheDocument();
    expect(screen.getByText(/₹399\+/)).toBeInTheDocument();

    expect(screen.queryByText(/login tab/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/register tab/i)).not.toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: /welcome back/i })
    ).toBeInTheDocument();

    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: /show password/i }));
    expect(passwordInput).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: /hide password/i }));
    expect(passwordInput).toHaveAttribute("type", "password");

    expect(
      screen.queryByRole("button", { name: /fill demo user/i })
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/testing right away/i)).not.toBeInTheDocument();

    fromToSpy.mockClear();
    fireEvent.click(screen.getByRole("tab", { name: /^create account$/i }));

    expect(
      await screen.findByRole("heading", { name: /create account/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /fill demo user/i })
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^create account/i })
    ).toBeInTheDocument();

    await waitFor(() => {
      const animatedTabFields = fromToSpy.mock.calls.some(
        ([target, fromVars, toVars]) =>
          target?.classList?.contains("auth-form-fields") &&
          fromVars?.opacity === 0 &&
          toVars?.opacity === 1
      );
      expect(animatedTabFields).toBe(true);
    });
  });

  it("enforces react-router-dom /auth SPA routing, Tailwind @custom-variant dark, Event Started state, Cancel Booking, and Admin modal/inline controls", async () => {
    const css = readFileSync(path.resolve(process.cwd(), "src/index.css"), "utf8");
    expect(css).toContain("@custom-variant dark");

    const startedEvent = {
      ...sampleEvents[0],
      id: "evt-past-1",
      event_code: "EVT-PAST-1",
      name: "Past Gala Concert",
      date_time: daysFromNow(-2),
      seats_available: 15,
    };

    const fetchMock = vi.fn((url, options = {}) => {
      if (url.includes("/api/auth/login")) {
        const body = JSON.parse(options.body || "{}");
        if (body.email === "user@example.com") {
          return mockJsonResponse({
            token: "jwt-token-user",
            user: { id: "u-1", name: "User", email: "user@example.com", role: "USER" },
          });
        }
        return mockJsonResponse({
          token: "jwt-token-admin",
          user: { id: "a-1", name: "Admin", email: "admin@example.com", role: "ADMIN" },
        });
      }
      if (url.includes("/api/events/evt-1/add-seats") && options.method === "POST") {
        return mockJsonResponse({ event: { ...sampleEvents[0], seats_available: 17 } });
      }
      if (url.includes("/api/events/evt-1") && options.method === "DELETE") {
        return mockJsonResponse({ message: "Deleted" });
      }
      if (url.includes("/api/events")) {
        return mockJsonResponse({ events: [sampleEvents[0], startedEvent] });
      }
      if (url.includes("/api/bookings/me")) {
        return mockJsonResponse({
          bookings: [
            {
              id: "bk-77",
              event_id: "evt-1",
              event_name: "Tech Summit",
              event_code: "EVT-101",
              venue: "Grand Hall",
              date_time: daysFromNow(7),
              tickets: 2,
              total_price: "100.00",
              status: "CONFIRMED",
            },
          ],
        });
      }
      return mockJsonResponse({});
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(window.location.pathname).toBe("/auth");
    });

    // 1. Standard USER sees Events + Event Started + My Bookings (Cancel Booking), no Admin Panel
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in/i }));

    await waitFor(() => {
      expect(window.location.pathname).toBe("/");
    });
    expect(
      screen.queryByRole("button", { name: /^admin panel$/i })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^events$/i }));
    await waitFor(() => {
      expect(window.location.pathname).toBe("/events");
    });

    const eventStartedBtn = await screen.findByRole("button", {
      name: /^event started$/i,
    });
    expect(eventStartedBtn).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /^my bookings$/i }));
    await waitFor(() => {
      expect(window.location.pathname).toBe("/bookings");
    });
    expect(await screen.findByText(/#bk-77/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^cancel booking$/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /logout/i }));
    await waitFor(() => {
      expect(window.location.pathname).toBe("/auth");
    });

    // 2. ADMIN logs in: My Bookings & booking buttons are hidden; Admin Panel CRUD works
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "admin@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in/i }));

    await waitFor(() => {
      expect(window.location.pathname).toBe("/admin");
    });

    // Inline row + Add Seats control on Manage Events
    const inlineSeatInput = await screen.findByLabelText(
      /add seats for tech summit/i
    );
    fireEvent.change(inlineSeatInput, { target: { value: "5" } });
    const inlineAddBtns = screen.getAllByRole("button", { name: /\+ add seats/i });
    fireEvent.click(inlineAddBtns[0]);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/events/evt-1/add-seats"),
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ seats: 5 }),
        })
      );
    });

    // Edit opens accessible modal/drawer dialog
    const editButtons = screen.getAllByRole("button", { name: /^edit$/i });
    fireEvent.click(editButtons[0]);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /cancel edit/i }));

    // Delete prompts for confirmation before calling DELETE
    const deleteButtons = screen.getAllByRole("button", { name: /^delete$/i });
    fireEvent.click(deleteButtons[0]);
    expect(
      fetchMock.mock.calls.some(([, opts]) => opts?.method === "DELETE")
    ).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: /confirm delete/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/events/evt-1"),
        expect.objectContaining({ method: "DELETE" })
      );
    });
  });

  it("enforces strict role separation hiding booking controls and My Bookings from ADMIN users", async () => {
    localStorage.setItem("tb_token", "jwt-token-admin");
    localStorage.setItem(
      "tb_user",
      JSON.stringify({
        id: "a-1",
        name: "Admin",
        email: "admin@example.com",
        role: "ADMIN",
      })
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(() => mockJsonResponse({ events: [sampleEvents[0], sampleEvents[2]] }))
    );

    render(<App />);

    await waitFor(() => {
      expect(window.location.pathname).toBe("/admin");
    });

    expect(await screen.findByText("Tech Summit")).toBeInTheDocument();

    // Navbar hides single-tab "Admin Panel" as well as Home, Events, and My Bookings for Admin
    expect(
      screen.queryByRole("navigation", { name: /primary/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^admin panel$/i })
    ).not.toBeInTheDocument();

    // No customer Book / Quick Book Pass controls or quantity inputs rendered for Admin
    expect(
      screen.queryByRole("button", { name: /quick book pass/i })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^book$/i })).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/tickets for tech summit/i)
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: /\+ create event/i })
    ).toBeInTheDocument();
  });

  it("streamlines AdminPanel without GSAP fades or duplicate Add Seats card, hides How It Works for Admin, and filters inventory live", async () => {
    localStorage.setItem("tb_token", "jwt-token-admin");
    localStorage.setItem(
      "tb_user",
      JSON.stringify({
        id: "a-1",
        name: "Admin",
        email: "admin@example.com",
        role: "ADMIN",
      })
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(() => mockJsonResponse({ events: [sampleEvents[0], sampleEvents[2]] }))
    );

    const fromToSpy = vi.spyOn(gsap, "fromTo");

    render(<App />);

    expect(
      await screen.findByText(/create events, update details, and manage seat inventory/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/02\s*\/\s*how it works/i)).not.toBeInTheDocument();

    // Summary pills visible
    expect(screen.getByText(/2 total events/i)).toBeInTheDocument();
    expect(screen.getByText(/12 open seats/i)).toBeInTheDocument();
    expect(screen.getByText(/1 sold out/i)).toBeInTheDocument();

    // No standalone Add Seats to Event card, no GSAP entrance/scroll animations in /admin
    expect(
      screen.queryByRole("heading", { name: /add seats to event/i })
    ).not.toBeInTheDocument();
    const animatedAdminTargets = fromToSpy.mock.calls.filter(([el]) =>
      el?.classList?.contains("admin-scroll-card")
    );
    expect(animatedAdminTargets).toHaveLength(0);

    // Collapsible Create New Event card
    const toggleCreateBtn = screen.getByRole("button", { name: /hide form/i });
    fireEvent.click(toggleCreateBtn);
    expect(
      screen.queryByPlaceholderText(/event description/i)
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /show create form/i }));
    expect(
      screen.getByPlaceholderText(/event description/i)
    ).toBeInTheDocument();

    // Live inventory search filter
    const filterInput = screen.getByPlaceholderText(
      /filter events by title, code, or venue/i
    );
    fireEvent.change(filterInput, { target: { value: "Sold Out" } });
    expect(screen.queryByText(/tech summit/i)).not.toBeInTheDocument();
    expect(screen.getByText(/sold out gala/i)).toBeInTheDocument();
  });

  it("opens read-only EventDetailsModal from View button in Admin Manage Events with Close Preview and Edit Event actions", async () => {
    localStorage.setItem("tb_token", "jwt-token-admin");
    localStorage.setItem(
      "tb_user",
      JSON.stringify({
        id: "a-1",
        name: "Admin",
        email: "admin@example.com",
        role: "ADMIN",
      })
    );
    vi.stubGlobal(
      "fetch",
      vi.fn((url) => {
        if (url.includes("/api/events/evt-1")) {
          return mockJsonResponse({ event: sampleEvents[0] });
        }
        return mockJsonResponse({ events: [sampleEvents[0]] });
      })
    );

    render(<App />);

    const viewBtn = await screen.findByRole("button", { name: /^view$/i });
    fireEvent.click(viewBtn);

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Tech Summit")).toBeInTheDocument();
    expect(
      within(dialog).getByText(/full-day summit with architecture tracks/i)
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByLabelText(/modal tickets/i)
    ).not.toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: /book \d+ ticket/i })
    ).not.toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: /close preview/i })
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: /edit event/i })
    ).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: /edit event/i }));
    const editDialog = await screen.findByRole("dialog");
    expect(within(editDialog).getByLabelText(/edit event name/i)).toHaveValue(
      "Tech Summit"
    );
  });

  it("paginates EventsDashboard via backend with page size 50 and AdminPanel Manage Events, applies GSAP scroll animation on Manage Events rows, and removes Admin Panel navbar tab", async () => {
    const fiftyFiveEvents = Array.from({ length: 55 }, (_, idx) => ({
      ...sampleEvents[0],
      id: `evt-page-${idx + 1}`,
      event_code: `EVT-P-${idx + 1}`,
      name: `Paged Event ${idx + 1}`,
      date_time: daysFromNow(idx + 2),
      seats_available: 10 + idx,
    }));

    // 1. Backend pagination in EventsDashboard with page size 50
    localStorage.setItem("tb_token", "jwt-token-user");
    localStorage.setItem(
      "tb_user",
      JSON.stringify({
        id: "u-1",
        name: "Rohith",
        email: "rohith@example.com",
        role: "USER",
      })
    );
    window.history.pushState({}, "", "/events");
    const fetchMock = vi.fn((url) => {
      const parsed = new URL(url, "http://localhost");
      const page = Number(parsed.searchParams.get("page") || 1);
      const limit = Number(parsed.searchParams.get("limit") || 50);
      const slice = fiftyFiveEvents.slice((page - 1) * limit, page * limit);
      return mockJsonResponse({
        events: slice,
        pagination: {
          page,
          limit,
          totalItems: fiftyFiveEvents.length,
          totalPages: Math.ceil(fiftyFiveEvents.length / limit),
          hasNextPage: page * limit < fiftyFiveEvents.length,
          hasPrevPage: page > 1,
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const { unmount } = render(<App />);

    expect(await screen.findByText("Paged Event 1")).toBeInTheDocument();
    expect(screen.getByText("Paged Event 50")).toBeInTheDocument();
    expect(screen.queryByText("Paged Event 51")).not.toBeInTheDocument();
    expect(screen.getByText(/showing 1–50 of 55/i)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/events?page=1&limit=50"),
      expect.any(Object)
    );

    fireEvent.click(screen.getByRole("button", { name: /^next$/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/events?page=2&limit=50"),
        expect.any(Object)
      );
    });
    expect(await screen.findByText("Paged Event 51")).toBeInTheDocument();
    expect(screen.getByText("Paged Event 55")).toBeInTheDocument();
    expect(screen.queryByText("Paged Event 1")).not.toBeInTheDocument();

    unmount();
    localStorage.clear();
    window.history.replaceState({}, "", "/");

    const manyAdminEvents = fiftyFiveEvents.slice(0, 8);
    vi.stubGlobal(
      "fetch",
      vi.fn(() => mockJsonResponse({ events: manyAdminEvents }))
    );

    // 2. Admin pagination + one-time GSAP animation in Manage Events + no Admin Panel tab in navbar
    localStorage.setItem("tb_token", "jwt-token-admin");
    localStorage.setItem(
      "tb_user",
      JSON.stringify({
        id: "a-1",
        name: "Admin",
        email: "admin@example.com",
        role: "ADMIN",
      })
    );
    const fromToSpy = vi.spyOn(gsap, "fromTo");
    const scrollTriggerSpy = vi.spyOn(ScrollTrigger, "create");
    render(<App />);

    expect(await screen.findByText("Paged Event 1")).toBeInTheDocument();
    expect(screen.queryByText("Paged Event 7")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^admin panel$/i })
    ).not.toBeInTheDocument();

    // Verify one-time GSAP arrival animation ran on Manage Events rows WITHOUT ScrollTrigger
    await waitFor(() => {
      const animatedManageRows = fromToSpy.mock.calls.some(([target, , toVars]) => {
        const list =
          target && typeof target.length === "number" ? [...target] : [target];
        return (
          list.some((el) => el?.classList?.contains("admin-manage-row")) &&
          Boolean(toVars?.stagger) &&
          !toVars?.paused
        );
      });
      const hasManageScrollTrigger = scrollTriggerSpy.mock.calls.some(([cfg]) =>
        cfg?.trigger?.classList?.contains("admin-manage-slot")
      );
      expect(animatedManageRows).toBe(true);
      expect(hasManageScrollTrigger).toBe(false);
    });

    fireEvent.click(screen.getByRole("button", { name: /^next$/i }));
    expect(await screen.findByText("Paged Event 7")).toBeInTheDocument();
    expect(screen.queryByText("Paged Event 1")).not.toBeInTheDocument();
  });

  it("keeps paginated container height stable on sparse final pages and reveals bottom-of-page items below 75vh", async () => {
    const manyEvents = Array.from({ length: 8 }, (_, idx) => ({
      ...sampleEvents[0],
      id: `evt-b-${idx + 1}`,
      event_code: `EVT-B-${idx + 1}`,
      name: `Bottom Event ${idx + 1}`,
      date_time: daysFromNow(idx + 2),
      seats_available: 12,
    }));

    localStorage.setItem("tb_token", "jwt-token-admin");
    localStorage.setItem(
      "tb_user",
      JSON.stringify({
        id: "a-1",
        name: "Admin",
        email: "admin@example.com",
        role: "ADMIN",
      })
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(() => mockJsonResponse({ events: manyEvents }))
    );

    const originalGetRect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      if (this.classList?.contains("admin-manage-slot")) {
        const idx = Number(
          this.textContent?.match(/Bottom Event (\d+)/)?.[1] || 1
        );
        // Bottom row on page 1 sits between 75vh (576px) and 100vh (768px) at page bottom
        if (idx === 6) {
          return {
            top: 660,
            bottom: 730,
            left: 0,
            right: 800,
            width: 800,
            height: 70,
          };
        }
        return {
          top: 200,
          bottom: 270,
          left: 0,
          right: 800,
          width: 800,
          height: 70,
        };
      }
      return originalGetRect.call(this);
    };

    try {
      render(<App />);

      expect(await screen.findByText("Bottom Event 6")).toBeInTheDocument();
      await new Promise((resolve) => requestAnimationFrame(resolve));

      // Wait for bottom row GSAP reveal at bottom of page (must not stay stuck at opacity 0)
      const rows = [...document.querySelectorAll(".admin-manage-row")];
      expect(rows).toHaveLength(6);
      await waitFor(() => {
        expect(Number(rows[5].style.opacity)).toBeGreaterThan(0);
      });

      // Switch to sparse page 2 (only 2 items): container preserves min-h-[430px]
      fireEvent.click(screen.getByRole("button", { name: /^next$/i }));
      expect(await screen.findByText("Bottom Event 7")).toBeInTheDocument();
      const manageListWrapper = document.querySelector(".admin-manage-list-wrap");
      expect(manageListWrapper?.className).toContain("min-h-[430px]");
    } finally {
      Element.prototype.getBoundingClientRect = originalGetRect;
    }
  });

  it("uses crisp white shade for light Navbar and adds ambient multi-layered spice to HomePage background", async () => {
    const css = readFileSync(path.resolve(process.cwd(), "src/index.css"), "utf8");
    expect(css).toMatch(/--bg-nav:\s*rgba\(255,\s*255,\s*255,/i);
    expect(css).toMatch(/\.editorial-dot-bg\s*\{[^}]*radial-gradient\(circle at/s);
    expect(css).toMatch(/\.home-hero-spice/s);

    localStorage.setItem("tb_token", "jwt-token-user");
    localStorage.setItem(
      "tb_user",
      JSON.stringify({
        id: "u-1",
        name: "Rohith",
        email: "rohith@example.com",
        role: "USER",
      })
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(() => mockJsonResponse({ events: [sampleEvents[0]] }))
    );

    render(<App />);

    expect(
      await screen.findByText(/live experiences, booked in seconds/i)
    ).toBeInTheDocument();
    expect(screen.getByTestId("home-bg-spice")).toBeInTheDocument();
  });

  it("applies editorial-dot-bg across the entire full-window wrapper without nested duplicates", () => {
    const css = readFileSync(path.resolve(process.cwd(), "src/index.css"), "utf8");
    expect(css).toMatch(/\.editorial-dot-bg\s*\{[^}]*background-attachment:\s*fixed/s);

    vi.stubGlobal("fetch", vi.fn(() => mockJsonResponse({ events: [] })));
    render(<App />);

    const dotLayers = [...document.querySelectorAll(".editorial-dot-bg")];
    expect(dotLayers).toHaveLength(1);
    expect(dotLayers[0].className).toContain("min-h-screen");
  });

  it("validates AuthModal, EventsDashboard filter modal, and AdminPanel Create/Edit forms in React before calling API", async () => {
    const fetchMock = vi.fn(() => mockJsonResponse({ events: [sampleEvents[0]] }));
    vi.stubGlobal("fetch", fetchMock);

    // 1. AuthModal validation (Login & Register)
    const { unmount } = render(<App />);
    const submitLoginBtn = screen.getByRole("button", { name: /^sign in/i });
    fireEvent.click(submitLoginBtn);

    expect(await screen.findByText("Email is required.")).toBeInTheDocument();
    expect(screen.getByText("Password is required.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "not-an-email" },
    });
    expect(screen.queryByText("Email is required.")).not.toBeInTheDocument();
    fireEvent.click(submitLoginBtn);
    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("tab", { name: /^create account$/i }));
    expect(
      screen.queryByText("Enter a valid email address.")
    ).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "valid@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^create account/i }));
    expect(await screen.findByText("Full name is required.")).toBeInTheDocument();
    expect(
      screen.getByText("Password must be at least 6 characters.")
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    unmount();

    // 2. EventsDashboard filter modal validation
    const onSearch = vi.fn();
    const { unmount: unmountDashboard } = render(
      <EventsDashboard
        events={[sampleEvents[0]]}
        loading={false}
        token="jwt-token-user"
        onSearch={onSearch}
        onResetSearch={vi.fn()}
        onBookingSuccess={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /filters/i }));
    fireEvent.change(screen.getByLabelText(/min price/i), {
      target: { value: "500" },
    });
    fireEvent.change(screen.getByLabelText(/max price/i), {
      target: { value: "100" },
    });
    fireEvent.change(screen.getByLabelText(/from date/i), {
      target: { value: "2027-05-10T10:00" },
    });
    fireEvent.change(screen.getByLabelText(/to date/i), {
      target: { value: "2027-05-01T10:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(
      await screen.findByText("Max price must be at least Min price.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("To date must be after From date.")
    ).toBeInTheDocument();
    expect(onSearch).not.toHaveBeenCalled();

    unmountDashboard();

    // 3. AdminPanel Create & Edit validation
    localStorage.setItem("tb_token", "jwt-token-admin");
    localStorage.setItem(
      "tb_user",
      JSON.stringify({
        id: "a-1",
        name: "Admin",
        email: "admin@example.com",
        role: "ADMIN",
      })
    );
    window.history.pushState({}, "", "/admin");
    fetchMock.mockClear();

    render(<App />);

    expect(
      await screen.findByRole("button", { name: /\+ create event/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /\+ create event/i }));
    expect(await screen.findByText("Event title is required.")).toBeInTheDocument();
    expect(screen.getByText("Event code is required.")).toBeInTheDocument();
    expect(screen.getByText("Category is required.")).toBeInTheDocument();
    expect(screen.getByText("Venue is required.")).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([, opts]) => opts?.method === "POST")
    ).toBe(false);

    fireEvent.change(screen.getByLabelText(/banner image url/i), {
      target: { value: "ftp://invalid.example/banner.png" },
    });
    fireEvent.click(screen.getByRole("button", { name: /\+ create event/i }));
    expect(
      await screen.findByText(
        "Image URL must be an http(s) URL or start with /."
      )
    ).toBeInTheDocument();

    fireEvent.click(await screen.findByRole("button", { name: /^edit$/i }));
    const editDialog = await screen.findByRole("dialog");
    fireEvent.change(within(editDialog).getByLabelText(/edit event name/i), {
      target: { value: "" },
    });
    fireEvent.change(within(editDialog).getByLabelText(/edit ticket price/i), {
      target: { value: "-5" },
    });
    fireEvent.click(within(editDialog).getByRole("button", { name: /save changes/i }));
    expect(
      await within(editDialog).findByText("Event title is required.")
    ).toBeInTheDocument();
    expect(
      within(editDialog).getByText("Ticket price must be 0 or greater.")
    ).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([, opts]) => opts?.method === "PUT")
    ).toBe(false);
  });
});
