import { useState } from "react";
import { apiRequest } from "../api/client.js";
import {
  formatCurrency,
  formatEventDate,
  isEventStarted,
} from "../utils/format.js";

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

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    onSearch({
      q: query.trim(),
      category: category.trim(),
      venue: venue.trim(),
      from: fromDate ? new Date(fromDate).toISOString() : "",
      to: toDate ? new Date(toDate).toISOString() : "",
      minPrice: minPrice.trim(),
      maxPrice: maxPrice.trim(),
    });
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

  return (
    <section className="space-y-6">
      <form
        onSubmit={handleFilterSubmit}
        className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events by name, code, or venue..."
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category (e.g. Music, Conference)"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="Venue"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="datetime-local"
            aria-label="From date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="datetime-local"
            aria-label="To date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="number"
            min={0}
            step="0.01"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min Price (₹)"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="number"
            min={0}
            step="0.01"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max Price (₹)"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition cursor-pointer"
            >
              Search
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 transition cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </form>

      {statusMessage && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading upcoming events...</p>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
          No matching upcoming events found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((event) => {
            const count = ticketCounts[event.id] ?? 1;
            const soldOut = event.seats_available <= 0;
            const hasStarted = isEventStarted(event.date_time);
            const bookingDisabled = soldOut || hasStarted;

            return (
              <article
                key={event.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-medium text-indigo-300 border border-indigo-500/30">
                      {event.category}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      {event.event_code}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white">{event.name}</h3>
                  <p className="text-sm text-slate-400">{event.venue}</p>
                  <p className="text-xs text-slate-400">
                    {formatEventDate(event.date_time)}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-800">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-white">
                      {formatCurrency(event.ticket_price)} / ticket
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        bookingDisabled ? "text-rose-400" : "text-emerald-400"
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
                      className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white disabled:opacity-50"
                    />
                    <button
                      type="button"
                      disabled={bookingDisabled || bookingEventId === event.id}
                      onClick={() => handleBook(event.id)}
                      className="flex-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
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
