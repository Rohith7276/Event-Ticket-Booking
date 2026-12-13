import { useRef, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useStaggerReveal } from "../hooks/useGsapAnimations.js";
import {
  formatCurrency,
  formatEventDate,
  getBookableMinPrice,
  isEventStarted,
} from "../utils/format.js";
import EventCard from "./EventCard.jsx";

export default function HomePage({
  events,
  loading,
  token,
  onNavigate,
  onBookingSuccess,
}) {
  const [ticketCounts, setTicketCounts] = useState({});
  const [bookingEventId, setBookingEventId] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const featuredGridRef = useRef(null);

  const upcomingEvents = events.filter((e) => !isEventStarted(e.date_time));
  const totalOpenSeats = events.reduce(
    (sum, e) => sum + Math.max(0, Number(e.seats_available) || 0),
    0
  );
  const lowestPrice = getBookableMinPrice(events);

  const featuredSource = upcomingEvents.length > 0 ? upcomingEvents : events;
  const featuredEvents = featuredSource.slice(0, 3);
  const nextUpEvent =
    upcomingEvents.find((e) => Number(e.seats_available) > 0) ||
    upcomingEvents[0] ||
    null;

  useStaggerReveal(
    featuredGridRef,
    ".event-card",
    loading ? "" : featuredEvents.map((e) => e.id).join(",")
  );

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
    <section className="space-y-10">
      <div className="booking-hero-grid">
        <div className="ticket-ad-banner">
          <div className="ad-right flex-1">
            <span className="ad-badge">LIMITED OFFER</span>
            <h2 className="ad-heading">Live Experiences, Starting from</h2>
            <div className="ad-price">
              {lowestPrice !== null ? formatCurrency(lowestPrice) : "—"}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                className="ad-cta"
                type="button"
                onClick={() => onNavigate("/events")}
              >
                Explore All Events &rarr;
              </button>
              <button
                type="button"
                onClick={() => onNavigate("/bookings")}
                className="rounded-[10px] border border-[#1E1E1E]/15 bg-white/60 px-5 py-3 text-sm font-bold text-[#1E1E1E] hover:border-[#C82323] hover:text-[#C82323] transition cursor-pointer"
              >
                My Bookings
              </button>
            </div>
          </div>

          <div className="w-full sm:w-64 shrink-0 rounded-2xl border border-[#C82323]/15 bg-white/80 p-4 space-y-2.5 z-10 self-center">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#C82323]">
                Next Event Starting Soon
              </span>
              <span className="h-2 w-2 rounded-full bg-[#1B7A43]" />
            </div>
            {nextUpEvent ? (
              <>
                <p className="text-sm font-bold text-[#1E1E1E] leading-snug">
                  {nextUpEvent.name}
                </p>
                <p className="text-xs text-[#5C5B57]">{nextUpEvent.venue}</p>
                <p className="text-xs text-[#787670]">
                  {formatEventDate(nextUpEvent.date_time)}
                </p>
                <div className="pt-2 border-t border-dashed border-[#1E1E1E]/15 flex items-center justify-between text-xs">
                  <span className="font-bold text-[#C82323]">
                    {formatCurrency(nextUpEvent.ticket_price)}
                  </span>
                  <span className="font-semibold text-[#1B7A43]">
                    {nextUpEvent.seats_available} seats left
                  </span>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#5C5B57]">
                New upcoming shows and conferences are added regularly.
              </p>
            )}
          </div>
        </div>

        <div className="stats-stack">
          <div className="stat-card">
            <div className="stat-content">
              <span className="stat-label">UPCOMING EVENTS</span>
              <div className="stat-value">{upcomingEvents.length}</div>
              <span className="stat-sub">Live &amp; scheduled</span>
            </div>
            <div className="stat-icon-box stat-icon-crimson" aria-hidden="true">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#C82323"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="4" width="18" height="18" rx="3" ry="3" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-content">
              <span className="stat-label">OPEN SEATS</span>
              <div className="stat-value stat-value-green">
                {totalOpenSeats.toLocaleString("en-IN")}
              </div>
              <span className="stat-sub">Available to book</span>
            </div>
            <div className="stat-icon-box stat-icon-green" aria-hidden="true">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#1B7A43"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3" />
                <path d="M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H7v-2a2 2 0 0 0-4 0Z" />
                <path d="M5 18v2" />
                <path d="M19 18v2" />
              </svg>
            </div>
          </div>
        </div>
      </div>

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

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold tracking-tight text-[#1E1E1E]">
            Featured Upcoming Events
          </h2>
          <button
            type="button"
            onClick={() => onNavigate("/events")}
            className="text-sm font-bold text-[#C82323] hover:text-[#a91c1c] transition cursor-pointer"
          >
            View all ({upcomingEvents.length}) &rarr;
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-[#5C5B57]">Loading featured events...</p>
        ) : featuredEvents.length === 0 ? (
          <div className="surface-card p-8 text-center text-sm text-[#5C5B57]">
            No upcoming events available right now.
          </div>
        ) : (
          <div
            ref={featuredGridRef}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {featuredEvents.map((event) => (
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
      </div>
    </section>
  );
}
