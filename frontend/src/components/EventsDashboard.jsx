import { useRef, useState } from "react";
import { apiRequest } from "../api/client.js";
import { usePanelEntrance, useStaggerReveal } from "../hooks/useGsapAnimations.js";
import { formatCurrency, isEventStarted } from "../utils/format.js";
import EventCard from "./EventCard.jsx";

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

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E1E1E]">
          Browse Events
        </h2>

        <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E1E1E]/10 bg-[#F8F7F2] px-3 py-1.5 text-[#1E1E1E]">
            <span className="h-2 w-2 rounded-full bg-[#C82323]" />
            {upcomingCount} Upcoming Events
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1B7A43]/25 bg-[#1B7A43]/10 px-3 py-1.5 text-[#1B7A43]">
            <span className="h-2 w-2 rounded-full bg-[#1B7A43]" />
            {totalOpenSeats.toLocaleString("en-IN")} Open Seats
          </span>
        </div>
      </div>

      <div className="surface-card p-4 sm:p-5 space-y-4">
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
                    ? "bg-[#C82323] text-[#F8F7F2] shadow-xs"
                    : "bg-white/75 text-[#5C5B57] border border-[#1E1E1E]/10 hover:border-[#C82323] hover:text-[#C82323]"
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
            className="flex-1 rounded-xl border border-[#1E1E1E]/15 bg-white px-3.5 py-2.5 text-sm text-[#1E1E1E] placeholder:text-[#787670] focus:border-[#C82323] focus:outline-none"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="rounded-xl bg-[#C82323] px-5 py-2.5 text-sm font-semibold text-[#F8F7F2] hover:bg-[#a91c1c] transition cursor-pointer"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setShowFilters(true)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition cursor-pointer ${
                activeAdvancedFilterCount > 0
                  ? "border-[#C82323] bg-[#C82323]/10 text-[#C82323]"
                  : "border-[#1E1E1E]/15 bg-white text-[#1E1E1E] hover:border-[#C82323] hover:text-[#C82323]"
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
                <span className="rounded-full bg-[#C82323] px-1.5 py-0.5 text-[11px] leading-none text-[#F8F7F2]">
                  {activeAdvancedFilterCount}
                </span>
              )}
            </button>
            {(query.trim() || activeAdvancedFilterCount > 0) && (
              <button
                type="button"
                onClick={handleClear}
                className="rounded-xl border border-[#1E1E1E]/15 bg-white px-3.5 py-2.5 text-sm font-medium text-[#5C5B57] hover:text-[#1E1E1E] transition cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1E1E]/40 backdrop-blur-xs p-4"
        >
          <div
            ref={filterModalRef}
            className="w-full max-w-lg rounded-[22px] border border-[#1E1E1E]/10 bg-[#F8F7F2] p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#1E1E1E]/10 pb-3">
              <div>
                <h3
                  id="filter-events-title"
                  className="text-lg font-bold text-[#1E1E1E]"
                >
                  Filter Events
                </h3>
                <p className="text-xs text-[#5C5B57]">
                  Narrow results by category, venue, date window, or ticket price
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[#5C5B57] hover:bg-white hover:text-[#1E1E1E] cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleApplyFilters} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="filter-category"
                    className="block text-xs font-semibold text-[#5C5B57] mb-1"
                  >
                    Category
                  </label>
                  <input
                    id="filter-category"
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Category (e.g. Concert, Conference)"
                    className="w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E] placeholder:text-[#787670] focus:border-[#C82323] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-venue"
                    className="block text-xs font-semibold text-[#5C5B57] mb-1"
                  >
                    Venue
                  </label>
                  <input
                    id="filter-venue"
                    type="text"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="Venue"
                    className="w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E] placeholder:text-[#787670] focus:border-[#C82323] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-from-date"
                    className="block text-xs font-semibold text-[#5C5B57] mb-1"
                  >
                    From Date
                  </label>
                  <input
                    id="filter-from-date"
                    type="datetime-local"
                    aria-label="From date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E] focus:border-[#C82323] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-to-date"
                    className="block text-xs font-semibold text-[#5C5B57] mb-1"
                  >
                    To Date
                  </label>
                  <input
                    id="filter-to-date"
                    type="datetime-local"
                    aria-label="To date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E] focus:border-[#C82323] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-min-price"
                    className="block text-xs font-semibold text-[#5C5B57] mb-1"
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
                    className="w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E] placeholder:text-[#787670] focus:border-[#C82323] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-max-price"
                    className="block text-xs font-semibold text-[#5C5B57] mb-1"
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
                    className="w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E] placeholder:text-[#787670] focus:border-[#C82323] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#1E1E1E]/10">
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-lg border border-[#1E1E1E]/15 bg-white px-3.5 py-2 text-sm font-medium text-[#5C5B57] hover:text-[#1E1E1E] transition cursor-pointer"
                >
                  Clear All
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFilters(false)}
                    className="rounded-lg border border-[#1E1E1E]/15 px-4 py-2 text-sm font-medium text-[#5C5B57] hover:bg-white transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#C82323] px-5 py-2 text-sm font-semibold text-[#F8F7F2] hover:bg-[#a91c1c] transition cursor-pointer"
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
        <div className="rounded-xl border border-[#1B7A43]/30 bg-[#1B7A43]/10 px-4 py-3 text-sm font-medium text-[#1B7A43]">
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl border border-[#C82323]/30 bg-[#C82323]/10 px-4 py-3 text-sm font-medium text-[#a91c1c]">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#5C5B57]">Loading upcoming events...</p>
      ) : events.length === 0 ? (
        <div className="surface-card p-8 text-center text-sm text-[#5C5B57]">
          No matching upcoming events found.
        </div>
      ) : (
        <div
          ref={gridRef}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              ticketCount={ticketCounts[event.id] ?? 1}
              onCountChange={(nextCount) =>
                setTicketCounts((prev) => ({
                  ...prev,
                  [event.id]: nextCount,
                }))
              }
              isBooking={bookingEventId === event.id}
              onBook={() => handleBook(event.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
