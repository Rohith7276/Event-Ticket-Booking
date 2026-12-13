import { useEffect, useRef, useState } from "react";
import { usePanelEntrance, useScrollReveal } from "../hooks/useGsapAnimations.js";
import { useTicketBooking } from "../hooks/useTicketBooking.js";
import { isEventStarted } from "../utils/format.js";
import EventCard from "./EventCard.jsx";
import EventDetailsModal from "./EventDetailsModal.jsx";
import PaginationControls from "./PaginationControls.jsx";

const QUICK_CATEGORIES = ["All", "Concert", "Conference", "Sports", "Theatre"];
const SEARCH_DEBOUNCE_MS = 300;
const EVENTS_PAGE_SIZE = 6;

export default function EventsDashboard({
  events,
  loading,
  token,
  theme = "light",
  isAdmin = false,
  onNavigate,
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
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const {
    ticketCounts,
    setTicketCount,
    bookingEventId,
    handleBook,
  } = useTicketBooking(token, onBookingSuccess);

  const totalPages = Math.max(1, Math.ceil(events.length / EVENTS_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedEvents = events.slice(
    (safePage - 1) * EVENTS_PAGE_SIZE,
    safePage * EVENTS_PAGE_SIZE
  );

  const gridRef = useRef(null);
  const filterModalRef = useRef(null);
  const searchTimerRef = useRef(null);
  const eventsSignature = paginatedEvents.map((e) => e.id).join(",");

  const clearSearchTimer = () => {
    if (searchTimerRef.current !== null) {
      clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
  };

  useEffect(() => clearSearchTimer, []);

  useScrollReveal(
    gridRef,
    ".ticket-slot",
    ".event-card",
    loading ? "" : `${eventsSignature}|page:${safePage}|${theme}`
  );
  usePanelEntrance(filterModalRef, showFilters);

  const runSearch = (overrides = {}) => {
    clearSearchTimer();
    setCurrentPage(1);
    const nextQuery = overrides.q !== undefined ? overrides.q : query;
    const nextCategory =
      overrides.category !== undefined ? overrides.category : category;
    onSearch({
      q: nextQuery.trim(),
      category: nextCategory.trim(),
      venue: venue.trim(),
      from: fromDate ? new Date(fromDate).toISOString() : "",
      to: toDate ? new Date(toDate).toISOString() : "",
      minPrice: minPrice.trim(),
      maxPrice: maxPrice.trim(),
    });
  };

  const handleQueryChange = (e) => {
    const nextQuery = e.target.value;
    setQuery(nextQuery);
    clearSearchTimer();
    searchTimerRef.current = setTimeout(() => {
      searchTimerRef.current = null;
      runSearch({ q: nextQuery });
    }, SEARCH_DEBOUNCE_MS);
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
    clearSearchTimer();
    setCurrentPage(1);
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
    <section className="space-y-6 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Browse Events
        </h2>

        <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[var(--text-primary)]">
            <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
            {upcomingCount} Upcoming Events
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-success)] bg-[var(--bg-success-soft)] px-3 py-1.5 text-[var(--text-success)]">
            <span className="h-2 w-2 rounded-full bg-[var(--text-success)]" />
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
                    ? "bg-[var(--accent)] text-[var(--accent-text)] shadow-xs"
                    : "bg-[var(--bg-pill)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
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
            onChange={handleQueryChange}
            placeholder="Search events by name, code, or venue..."
            className="theme-input flex-1 rounded-xl px-3.5 py-2.5 text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] transition cursor-pointer"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setShowFilters(true)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition cursor-pointer ${
                activeAdvancedFilterCount > 0
                  ? "border-[var(--accent)] bg-[var(--bg-danger-soft)] text-[var(--accent)]"
                  : "border-[var(--border-input)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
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
                <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[11px] leading-none text-[var(--accent-text)]">
                  {activeAdvancedFilterCount}
                </span>
              )}
            </button>
            {(query.trim() || activeAdvancedFilterCount > 0) && (
              <button
                type="button"
                onClick={handleClear}
                className="rounded-xl border border-[var(--border-input)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop)] backdrop-blur-xs p-4"
        >
          <div
            ref={filterModalRef}
            className="w-full max-w-lg rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h3
                  id="filter-events-title"
                  className="text-lg font-bold text-[var(--text-primary)]"
                >
                  Filter Events
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Narrow results by category, venue, date window, or ticket price
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleApplyFilters} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="filter-category"
                    className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                  >
                    Category
                  </label>
                  <input
                    id="filter-category"
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Category (e.g. Concert, Conference)"
                    className="theme-input w-full rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-venue"
                    className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                  >
                    Venue
                  </label>
                  <input
                    id="filter-venue"
                    type="text"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="Venue"
                    className="theme-input w-full rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-from-date"
                    className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                  >
                    From Date
                  </label>
                  <input
                    id="filter-from-date"
                    type="datetime-local"
                    aria-label="From date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="theme-input w-full rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-to-date"
                    className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                  >
                    To Date
                  </label>
                  <input
                    id="filter-to-date"
                    type="datetime-local"
                    aria-label="To date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="theme-input w-full rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-min-price"
                    className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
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
                    className="theme-input w-full rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-max-price"
                    className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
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
                    className="theme-input w-full rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-subtle)] px-3.5 py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
                >
                  Clear All
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFilters(false)}
                    className="rounded-lg border border-[var(--border-input)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] transition cursor-pointer"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[var(--text-secondary)]">Loading upcoming events...</p>
      ) : events.length === 0 ? (
        <div className="surface-card p-8 text-center text-sm text-[var(--text-secondary)]">
          No matching upcoming events found.
        </div>
      ) : (
        <div
          className={
            totalPages > 1
              ? "events-page-wrap min-h-[540px] flex flex-col justify-between gap-6"
              : "events-page-wrap space-y-6"
          }
        >
          <div
            ref={gridRef}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {paginatedEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                ticketCount={ticketCounts[event.id] ?? 1}
                onCountChange={(nextCount) => setTicketCount(event.id, nextCount)}
                isBooking={bookingEventId === event.id}
                onBook={() => handleBook(event.id)}
                onSelect={setSelectedEvent}
                isAdmin={isAdmin}
                onManage={() => onNavigate?.("/admin")}
              />
            ))}
          </div>

          <PaginationControls
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={events.length}
            pageSize={EVENTS_PAGE_SIZE}
            onPageChange={(nextPage) => {
              setCurrentPage(nextPage);
              window.scrollTo?.(0, 0);
            }}
          />
        </div>
      )}

      {selectedEvent && (
        <EventDetailsModal
          key={selectedEvent.id}
          event={selectedEvent}
          token={token}
          initialTicketCount={ticketCounts[selectedEvent.id] ?? 1}
          isAdmin={isAdmin}
          onManage={() => onNavigate?.("/admin")}
          onClose={() => setSelectedEvent(null)}
          onBookingSuccess={onBookingSuccess}
        />
      )}
    </section>
  );
}
