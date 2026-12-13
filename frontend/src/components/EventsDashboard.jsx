import { useRef, useState } from "react";
import { apiRequest } from "../api/client.js";
import { usePanelEntrance, useStaggerReveal } from "../hooks/useGsapAnimations.js";
import {
  formatCurrency,
  formatEventDate,
  isEventStarted,
} from "../utils/format.js";
import TicketStartingBanner from "./TicketStartingBanner.jsx";

const QUICK_CATEGORIES = ["All", "Concert", "Conference", "Sports", "Theatre"];

export default function EventsDashboard({
  events,
  loading,
  token,
  onSearch,
  onResetSearch,
  onBookingSuccess,
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [venue, setVenue] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const [ticketCounts, setTicketCounts] = useState({});
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [bookingEventId, setBookingEventId] = useState(null);

  const gridRef = useRef(null);
  const filterModalRef = useRef(null);
  const eventsSignature = events.map((e) => e.id).join(",");

  useStaggerReveal(gridRef, ".event-card", loading ? "" : eventsSignature);
  usePanelEntrance(filterModalRef, showFilters);

  const runSearch = (overrides = {}) => {
    const nextCategory =
      overrides.category !== undefined ? overrides.category : category;
    onSearch({
      q: query.trim(),
      category: nextCategory.trim(),
      venue: venue.trim(),
      from: fromDate ? new Date(fromDate).toISOString() : "",
      to: toDate ? new Date(toDate).toISOString() : "",
      minPrice: minPrice.trim(),
      maxPrice: maxPrice.trim(),
    });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    runSearch();
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    runSearch();
    setShowFilters(false);
  };

  const handleQuickCategory = (pill) => {
    const next = pill === "All" ? "" : pill;
    setCategory(next);
    runSearch({ category: next });
  };

  const handleClear = () => {
    setQuery("");
    setCategory("");
    setVenue("");
    setFromDate("");
    setToDate("");
    setMinPrice("");
    setMaxPrice("");
    setShowFilters(false);
    onResetSearch();
  };

  const handleBook = async (eventId) => {
    const tickets = Number(ticketCounts[eventId] || 1);
    setBookingEventId(eventId);
    setStatusMessage("");
    setErrorMessage("");

    try {
      const res = await apiRequest(`/api/events/${eventId}/book`, {
        method: "POST",
        token,
        body: { tickets },
      });
      setStatusMessage(
        `Booking confirmed for ${res.booking.tickets} ticket(s)! Total: ${formatCurrency(
          res.booking.total_price
        )}`
      );
      onBookingSuccess();
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setBookingEventId(null);
    }
  };

  const activeAdvancedFilterCount = [
    category.trim(),
    venue.trim(),
    fromDate,
    toDate,
    minPrice.trim(),
    maxPrice.trim(),
  ].filter(Boolean).length;

  const upcomingCount = events.filter((e) => !isEventStarted(e.date_time)).length;
  const totalOpenSeats = events.reduce(
    (sum, e) => sum + Math.max(0, Number(e.seats_available) || 0),
    0
  );
  const bookableEvents = events.filter(
    (e) => !isEventStarted(e.date_time) && e.seats_available > 0
  );
  const priceSource = bookableEvents.length > 0 ? bookableEvents : events;
  const lowestPrice =
    priceSource.length > 0
      ? Math.min(...priceSource.map((e) => Number(e.ticket_price) || 0))
      : null;

  const handleBannerBookNow = () => {
    gridRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 flex">
          <TicketStartingBanner
            priceText={lowestPrice !== null ? formatCurrency(lowestPrice) : "—"}
            disabled={events.length === 0}
            onBookNow={handleBannerBookNow}
          />
        </div>

        <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-4">
          <div className="rounded-2xl border border-[#E6E1D6] bg-white px-5 py-4 shadow-xs flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6E655E]">
              Upcoming Events
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#1F1A17]">
              {upcomingCount}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E6E1D6] bg-white px-5 py-4 shadow-xs flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6E655E]">
              Open Seats
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#1F7A4C]">
              {totalOpenSeats.toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E6E1D6] bg-white p-4 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {QUICK_CATEGORIES.map((pill) => {
            const isActive =
              pill === "All"
                ? category.trim() === ""
                : category.trim().toLowerCase() === pill.toLowerCase();

            return (
              <button
                key={pill}
                type="button"
                onClick={() => handleQuickCategory(pill)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? "bg-[#BB3333] text-white shadow-xs"
                    : "bg-[#F8F7F2] text-[#524A44] border border-[#E6E1D6] hover:border-[#BB3333] hover:text-[#BB3333]"
                }`}
              >
                {pill}
              </button>
            );
          })}
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events by name, code, or venue..."
            className="flex-1 rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3.5 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="rounded-lg bg-[#BB3333] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9E2828] transition cursor-pointer"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setShowFilters(true)}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition cursor-pointer ${
                activeAdvancedFilterCount > 0
                  ? "border-[#BB3333] bg-[#BB3333]/10 text-[#BB3333]"
                  : "border-[#D8D0C2] bg-[#F8F7F2] text-[#1F1A17] hover:border-[#BB3333] hover:text-[#BB3333]"
              }`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-4 w-4"
              >
                <path
                  fillRule="evenodd"
                  d="M2.628 1.601C5.028 1.206 7.49 1 10 1s4.973.206 7.372.601a.75.75 0 0 1 .628.74v2.288a2.25 2.25 0 0 1-.659 1.59l-4.682 4.683a2.25 2.25 0 0 0-.659 1.59v3.037c0 .684-.31 1.33-.844 1.757l-1.937 1.55A.75.75 0 0 1 8 18.25v-5.757a2.25 2.25 0 0 0-.659-1.591L2.659 6.22A2.25 2.25 0 0 1 2 4.629V2.34a.75.75 0 0 1 .628-.74Z"
                  clipRule="evenodd"
                />
              </svg>
              Filters
              {activeAdvancedFilterCount > 0 && (
                <span className="rounded-full bg-[#BB3333] px-1.5 py-0.5 text-[11px] leading-none text-white">
                  {activeAdvancedFilterCount}
                </span>
              )}
            </button>
            {(query.trim() || activeAdvancedFilterCount > 0) && (
              <button
                type="button"
                onClick={handleClear}
                className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#524A44] hover:bg-[#EFECE3] transition cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      {showFilters && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="filter-events-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1A17]/40 backdrop-blur-xs p-4"
        >
          <div
            ref={filterModalRef}
            className="w-full max-w-lg rounded-2xl border border-[#E6E1D6] bg-white p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#EFECE3] pb-3">
              <div>
                <h2
                  id="filter-events-title"
                  className="text-lg font-bold text-[#1F1A17]"
                >
                  Filter Events
                </h2>
                <p className="text-xs text-[#6E655E]">
                  Narrow results by category, venue, date window, or ticket price
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                className="rounded-lg px-2.5 py-1 text-xs font-medium text-[#6E655E] hover:bg-[#F8F7F2] hover:text-[#1F1A17] cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleApplyFilters} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="filter-category"
                    className="block text-xs font-medium text-[#524A44] mb-1"
                  >
                    Category
                  </label>
                  <input
                    id="filter-category"
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Category (e.g. Concert, Conference)"
                    className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-venue"
                    className="block text-xs font-medium text-[#524A44] mb-1"
                  >
                    Venue
                  </label>
                  <input
                    id="filter-venue"
                    type="text"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="Venue"
                    className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-from-date"
                    className="block text-xs font-medium text-[#524A44] mb-1"
                  >
                    From Date
                  </label>
                  <input
                    id="filter-from-date"
                    type="datetime-local"
                    aria-label="From date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] focus:border-[#BB3333] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-to-date"
                    className="block text-xs font-medium text-[#524A44] mb-1"
                  >
                    To Date
                  </label>
                  <input
                    id="filter-to-date"
                    type="datetime-local"
                    aria-label="To date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] focus:border-[#BB3333] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-min-price"
                    className="block text-xs font-medium text-[#524A44] mb-1"
                  >
                    Min Price (₹)
                  </label>
                  <input
                    id="filter-min-price"
                    type="number"
                    min={0}
                    step="0.01"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="Min Price (₹)"
                    className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-max-price"
                    className="block text-xs font-medium text-[#524A44] mb-1"
                  >
                    Max Price (₹)
                  </label>
                  <input
                    id="filter-max-price"
                    type="number"
                    min={0}
                    step="0.01"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="Max Price (₹)"
                    className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#EFECE3]">
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3.5 py-2 text-sm font-medium text-[#524A44] hover:bg-[#EFECE3] transition cursor-pointer"
                >
                  Clear All
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFilters(false)}
                    className="rounded-lg border border-[#D8D0C2] px-4 py-2 text-sm font-medium text-[#524A44] hover:bg-[#F8F7F2] transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#BB3333] px-5 py-2 text-sm font-semibold text-white hover:bg-[#9E2828] transition cursor-pointer"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {statusMessage && (
        <div className="rounded-xl border border-[#1F7A4C]/30 bg-[#1F7A4C]/10 px-4 py-3 text-sm font-medium text-[#1F7A4C]">
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl border border-[#BB3333]/30 bg-[#BB3333]/10 px-4 py-3 text-sm font-medium text-[#9E2828]">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#6E655E]">Loading upcoming events...</p>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E1D6] bg-white p-8 text-center text-sm text-[#6E655E]">
          No matching upcoming events found.
        </div>
      ) : (
        <div
          ref={gridRef}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {events.map((event) => {
            const count = ticketCounts[event.id] ?? 1;
            const soldOut = event.seats_available <= 0;
            const hasStarted = isEventStarted(event.date_time);
            const bookingDisabled = soldOut || hasStarted;

            return (
              <article
                key={event.id}
                className="event-card relative flex flex-col justify-between rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-[#BB3333]/45 transition duration-200 space-y-4 overflow-hidden"
              >
                <div className="absolute inset-x-0 top-0 h-1 bg-[#BB3333]" />

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#BB3333]/10 px-2.5 py-0.5 text-xs font-semibold text-[#BB3333] border border-[#BB3333]/25">
                      {event.category}
                    </span>
                    <span className="text-xs font-mono text-[#6E655E]">
                      {event.event_code}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#1F1A17]">
                    {event.name}
                  </h3>
                  <p className="text-sm text-[#524A44]">{event.venue}</p>
                  <p className="text-xs text-[#6E655E]">
                    {formatEventDate(event.date_time)}
                  </p>
                </div>

                <div className="relative space-y-3 pt-4 border-t border-dashed border-[#D8D0C2]">
                  <span
                    aria-hidden="true"
                    className="absolute -left-7.5 -top-2.5 h-5 w-5 rounded-full bg-[#F8F7F2] border border-[#E6E1D6]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -right-7.5 -top-2.5 h-5 w-5 rounded-full bg-[#F8F7F2] border border-[#E6E1D6]"
                  />

                  <div className="flex items-center justify-between text-sm">
                    <span className="font-bold text-[#1F1A17]">
                      {formatCurrency(event.ticket_price)} / ticket
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        bookingDisabled ? "text-[#BB3333]" : "text-[#1F7A4C]"
                      }`}
                    >
                      {hasStarted
                        ? "Started"
                        : soldOut
                          ? "Sold Out"
                          : `${event.seats_available} seats left`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, event.seats_available)}
                      value={count}
                      disabled={bookingDisabled}
                      onChange={(e) =>
                        setTicketCounts((prev) => ({
                          ...prev,
                          [event.id]: Math.max(1, Number(e.target.value) || 1),
                        }))
                      }
                      aria-label={`Tickets for ${event.name}`}
                      className="w-20 rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-2.5 py-2 text-sm text-[#1F1A17] disabled:opacity-50"
                    />
                    <button
                      type="button"
                      disabled={bookingDisabled || bookingEventId === event.id}
                      onClick={() => handleBook(event.id)}
                      className="flex-1 rounded-lg bg-[#BB3333] px-3 py-2 text-sm font-semibold text-white hover:bg-[#9E2828] disabled:bg-[#D8D0C2] disabled:text-[#6E655E] disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      {bookingEventId === event.id ? "Booking..." : "Book"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
