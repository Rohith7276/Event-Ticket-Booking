import { useRef, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useStaggerReveal } from "../hooks/useGsapAnimations.js";
import {
  formatCurrency,
  formatEventDate,
  isEventStarted,
} from "../utils/format.js";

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
  const [ticketCounts, setTicketCounts] = useState({});
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [bookingEventId, setBookingEventId] = useState(null);

  const gridRef = useRef(null);
  const eventsSignature = events.map((e) => e.id).join(",");
  useStaggerReveal(gridRef, ".event-card", loading ? "" : eventsSignature);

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

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    runSearch();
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

  const upcomingCount = events.filter((e) => !isEventStarted(e.date_time)).length;
  const totalOpenSeats = events.reduce(
    (sum, e) => sum + Math.max(0, Number(e.seats_available) || 0),
    0
  );
  const lowestPrice =
    events.length > 0
      ? Math.min(...events.map((e) => Number(e.ticket_price) || 0))
      : null;

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#E6E1D6] bg-white px-5 py-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6E655E]">
            Upcoming Events
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#1F1A17]">
            {upcomingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6E1D6] bg-white px-5 py-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6E655E]">
            Open Seats
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#1F7A4C]">
            {totalOpenSeats.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6E1D6] bg-white px-5 py-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6E655E]">
            Tickets Starting From
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#BB3333]">
            {lowestPrice !== null ? formatCurrency(lowestPrice) : "—"}
          </p>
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

        <form onSubmit={handleFilterSubmit} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events by name, code, or venue..."
              className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category (e.g. Concert, Conference)"
              className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Venue"
              className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="datetime-local"
              aria-label="From date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] focus:border-[#BB3333] focus:bg-white focus:outline-none"
            />
            <input
              type="datetime-local"
              aria-label="To date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] focus:border-[#BB3333] focus:bg-white focus:outline-none"
            />
            <input
              type="number"
              min={0}
              step="0.01"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min Price (₹)"
              className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
            />
            <input
              type="number"
              min={0}
              step="0.01"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max Price (₹)"
              className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-lg bg-[#BB3333] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9E2828] transition cursor-pointer"
              >
                Search
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#524A44] hover:bg-[#EFECE3] transition cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </form>
      </div>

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
