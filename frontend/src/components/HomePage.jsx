import { useEffect, useRef, useState } from "react";
import {
  useHomeChoreography,
  useScrollReveal,
} from "../hooks/useGsapAnimations.js";
import { useTicketBooking } from "../hooks/useTicketBooking.js";
import {
  formatCurrency,
  formatEventDate,
  getBookableMinPrice,
  isEventStarted,
} from "../utils/format.js";
import EventCard from "./EventCard.jsx";
import EventDetailsModal from "./EventDetailsModal.jsx";

const HOW_IT_WORKS_STEPS = [
  {
    index: "01",
    title: "01. Pick Your Event",
    body: "Browse live concerts, summits, sports, and theatre shows with real-time seat counts.",
  },
  {
    index: "02",
    title: "02. Instant Seat Lock",
    body: "Selected seats are reserved atomically at checkout so nobody snags your spot mid-booking.",
  },
  {
    index: "03",
    title: "03. Instant Digital Pass",
    body: "Access your confirmed booking codes immediately under My Bookings.",
  },
];

function padTwo(num) {
  return String(Math.max(0, Math.floor(num))).padStart(2, "0");
}

function getCountdownParts(dateTime, nowMs) {
  const diffMs = Math.max(0, new Date(dateTime).getTime() - nowMs);
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hrs = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return {
    days: padTwo(days),
    hrs: padTwo(hrs),
    mins: padTwo(mins),
    secs: padTwo(secs),
  };
}

function estimateCapacity(seatsAvailable) {
  const seats = Math.max(0, Number(seatsAvailable) || 0);
  if (seats <= 150) return 150;
  return Math.ceil(seats / 50) * 50;
}

export default function HomePage({
  events,
  loading,
  token,
  theme = "light",
  isAdmin = false,
  onNavigate,
  onBookingSuccess,
}) {
  const homeRootRef = useRef(null);
  const ticketPassRef = useRef(null);
  const featuredGridRef = useRef(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const {
    ticketCounts,
    setTicketCount,
    bookingEventId,
    handleBook,
  } = useTicketBooking(token, onBookingSuccess);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(intervalId);
  }, []);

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

  useHomeChoreography(homeRootRef, ticketPassRef, {
    upcomingCount: upcomingEvents.length,
    totalOpenSeats,
    startingPrice: lowestPrice ?? 0,
    loading,
    theme,
  });

  useScrollReveal(
    featuredGridRef,
    ".ticket-slot",
    ".event-card",
    loading ? "" : `${featuredEvents.map((e) => e.id).join(",")}|${theme}`
  );

  const countdown = nextUpEvent
    ? getCountdownParts(nextUpEvent.date_time, nowMs)
    : { days: "00", hrs: "00", mins: "00", secs: "00" };
  const nextSeats = Math.max(0, Number(nextUpEvent?.seats_available) || 0);
  const nextCapacity = nextUpEvent ? estimateCapacity(nextSeats) : 150;
  const availabilityPct = Math.min(
    100,
    Math.round((nextSeats / Math.max(1, nextCapacity)) * 100)
  );
  const filledBlocks = Math.round((availabilityPct / 100) * 12);

  return (
    <section
      ref={homeRootRef}
      className="editorial-dot-bg space-y-12 rounded-3xl p-2 sm:p-4 pb-10"
    >
      <div className="home-hero-spice relative overflow-hidden rounded-3xl border border-[var(--border-editorial)] p-6 sm:p-8 lg:p-10 shadow-[0_14px_40px_rgba(30,30,30,0.045)] dark:shadow-[0_18px_44px_rgba(0,0,0,0.35)]">
        <div
          data-testid="home-bg-spice"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -top-24 -right-20 h-80 w-80 rounded-full bg-[#C82323]/12 dark:bg-[#E03E3E]/16 blur-3xl" />
          <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-[#1B7A43]/10 dark:bg-[#22A05B]/12 blur-3xl" />
          <div className="absolute top-10 right-16 h-56 w-56 rounded-full border border-[#C82323]/12 dark:border-[#E03E3E]/15" />
          <div className="absolute top-16 right-22 h-44 w-44 rounded-full border border-dashed border-[#C82323]/15 dark:border-[#E03E3E]/20" />
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <span className="home-hero-stagger inline-flex items-center gap-2.5 rounded-full border border-[var(--border-editorial)] bg-[var(--bg-surface)] px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-[var(--text-primary)]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--text-success)] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--text-success)]" />
            </span>
            Real-Time Seat Locking Active
          </span>

          <h2 className="home-hero-stagger editorial-headline text-[var(--text-primary)]">
            Live experiences, booked in seconds.
          </h2>

          <p className="home-hero-stagger text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-xl">
            Instant seat locking, zero double-bookings. Tickets starting from{" "}
            <span className="font-semibold text-[var(--brand-primary)]">
              {lowestPrice !== null ? formatCurrency(lowestPrice) : "—"}
            </span>
            .
          </p>

          <div className="home-hero-stagger flex flex-wrap items-center gap-3">
            <button
              className="ad-cta"
              type="button"
              onClick={() => onNavigate("/events")}
            >
              Explore All Events &rarr;
            </button>
            <button
              type="button"
              onClick={() => onNavigate(isAdmin ? "/admin" : "/bookings")}
              className="rounded-[10px] border border-[var(--border-editorial)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
            >
              {isAdmin ? "Admin Panel" : "My Bookings"}
            </button>
          </div>

          <div className="home-hero-stagger grid grid-cols-3 border-y border-[var(--border-editorial)] divide-x divide-[var(--border-editorial)] py-4">
            <div className="pr-4">
              <div className="flex items-baseline gap-1">
                <span
                  data-target={upcomingEvents.length}
                  className="hero-counter font-anton text-2xl sm:text-3xl text-[var(--text-primary)]"
                >
                  {upcomingEvents.length}
                </span>
              </div>
              <span className="block font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Upcoming Events
              </span>
            </div>

            <div className="px-4">
              <div className="flex items-baseline gap-1">
                <span
                  data-target={totalOpenSeats}
                  data-locale="true"
                  className="hero-counter font-anton text-2xl sm:text-3xl text-[var(--text-success)]"
                >
                  {totalOpenSeats.toLocaleString("en-IN")}
                </span>
              </div>
              <span className="block font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Open Seats Live
              </span>
            </div>

            <div className="pl-4">
              <div className="flex items-baseline gap-0.5 text-2xl sm:text-3xl font-instrument-serif italic text-[var(--accent)]">
                <span>₹</span>
                <span
                  data-target={lowestPrice !== null ? Math.round(lowestPrice) : 0}
                  className="hero-counter"
                >
                  {lowestPrice !== null ? Math.round(lowestPrice) : 0}
                </span>
              </div>
              <span className="block font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Starting Price
              </span>
            </div>
          </div>
        </div>

        <div
          className="lg:col-span-5"
          style={{ perspective: "900px" }}
        >
          <div
            ref={ticketPassRef}
            style={{ transformStyle: "preserve-3d" }}
            className="hero-ticket-pass surface-card relative overflow-hidden border border-[var(--border-editorial)] bg-[var(--bg-surface)] p-6 space-y-5"
          >
            <div className="absolute inset-x-0 top-0 h-[2px] bg-[var(--brand-primary)]" />

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-[var(--brand-tint-text)]">
                <span className="h-2 w-2 rounded-full bg-[var(--status-green)]" />
                Next Event Starting Soon
              </span>
              <span className="rounded border border-[var(--border-nested)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                {nextUpEvent?.event_code || "LIVE PASS"}
              </span>
            </div>

            {nextUpEvent ? (
              <>
                <div className="space-y-1">
                  <p className="font-anton text-2xl tracking-wide text-[var(--text-primary)] leading-tight">
                    {nextUpEvent.name}
                  </p>
                  <p className="text-sm font-medium text-[var(--text-secondary)]">
                    {nextUpEvent.venue}
                  </p>
                  <p className="font-mono text-xs text-[var(--text-muted)]">
                    {formatEventDate(nextUpEvent.date_time)}
                  </p>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { value: countdown.days, label: "DAYS" },
                    { value: countdown.hrs, label: "HRS" },
                    { value: countdown.mins, label: "MINS" },
                    { value: countdown.secs, label: "SECS" },
                  ].map((unit) => (
                    <div
                      key={unit.label}
                      className="rounded-xl border border-[var(--border-nested)] bg-[var(--bg-elevated)] py-2.5 px-1"
                    >
                      <span className="block font-mono text-lg font-extrabold text-[var(--text-primary)]">
                        {unit.value}
                      </span>
                      <span className="block font-mono text-[10px] tracking-widest text-[var(--text-muted)]">
                        {unit.label}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="relative pt-4 border-t border-dashed border-[var(--border-dashed)] space-y-3">
                  <span
                    aria-hidden="true"
                    className="absolute -left-8.5 -top-2.5 h-5 w-5 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-editorial)]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -right-8.5 -top-2.5 h-5 w-5 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-editorial)]"
                  />

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="text-[var(--text-muted)]">
                        SEAT MAP LIVE
                      </span>
                      <span className="font-semibold text-[var(--status-green)]">
                        {nextSeats} / {nextCapacity} seats available
                      </span>
                    </div>
                    <div className="grid grid-cols-12 gap-1" aria-hidden="true">
                      {Array.from({ length: 12 }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`h-2 rounded-xs ${
                            idx < filledBlocks
                              ? "bg-[var(--status-green)]"
                              : "bg-[var(--seat-taken-bg)]"
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div>
                      <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        Pass Price
                      </span>
                      <span className="font-instrument-serif italic text-2xl text-[var(--accent)]">
                        {formatCurrency(nextUpEvent.ticket_price)}
                      </span>
                    </div>
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => onNavigate("/admin")}
                        className="rounded-[10px] bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] transition cursor-pointer"
                      >
                        Manage Events &rarr;
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={
                          nextSeats <= 0 || bookingEventId === nextUpEvent.id
                        }
                        onClick={() => handleBook(nextUpEvent.id)}
                        className="rounded-[10px] bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] disabled:opacity-50 transition cursor-pointer"
                      >
                        {nextSeats <= 0
                          ? "Sold Out"
                          : bookingEventId === nextUpEvent.id
                            ? "Booking..."
                            : "Quick Book Pass \u2192"}
                      </button>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-[var(--text-secondary)]">
                New upcoming shows and conferences are added regularly.
              </p>
            )}
          </div>
        </div>
        </div>
      </div>

      <div className="space-y-5 pt-2 border-t border-[var(--border-editorial)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-3">
            <h2 className="font-mono text-xs sm:text-sm font-bold uppercase tracking-widest text-[var(--text-primary)]">
              01 / FEATURED UPCOMING EVENTS
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("/events")}
            className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--accent)] hover:text-[var(--accent-hover)] transition cursor-pointer"
          >
            View all ({upcomingEvents.length}) &rarr;
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-[var(--text-secondary)]">
            Loading featured events...
          </p>
        ) : featuredEvents.length === 0 ? (
          <div className="surface-card border border-[var(--border-editorial)] p-8 text-center text-sm text-[var(--text-secondary)]">
            No upcoming events available right now.
          </div>
        ) : (
          <div
            ref={featuredGridRef}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {featuredEvents.map((event, index) => (
              <EventCard
                key={event.id}
                event={event}
                indexLabel={String(index + 1).padStart(2, "0")}
                ticketCount={ticketCounts[event.id] ?? 1}
                onCountChange={(nextCount) => setTicketCount(event.id, nextCount)}
                isBooking={bookingEventId === event.id}
                onBook={() => handleBook(event.id)}
                onSelect={setSelectedEvent}
                isAdmin={isAdmin}
                onManage={() => onNavigate("/admin")}
              />
            ))}
          </div>
        )}
      </div>

      {!isAdmin && (
        <div className="space-y-5 pt-2 border-t border-[var(--border-editorial)]">
          <h2 className="font-mono text-xs sm:text-sm font-bold uppercase tracking-widest text-[var(--text-primary)]">
            02 / HOW IT WORKS
          </h2>

          <div className="how-it-works-strip grid grid-cols-1 md:grid-cols-3 rounded-2xl border border-[var(--border-editorial)] bg-[var(--bg-surface)] divide-y md:divide-y-0 md:divide-x divide-[var(--border-editorial)] overflow-hidden">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <div
                key={step.index}
                className="how-it-works-item p-6 space-y-2.5"
              >
                <span className="inline-block font-mono text-xs font-bold text-[var(--accent)]">
                  {step.index}
                </span>
                <h3 className="text-base font-extrabold tracking-tight text-[var(--text-primary)]">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedEvent && (
        <EventDetailsModal
          key={selectedEvent.id}
          event={selectedEvent}
          token={token}
          initialTicketCount={ticketCounts[selectedEvent.id] ?? 1}
          isAdmin={isAdmin}
          onManage={() => onNavigate("/admin")}
          onClose={() => setSelectedEvent(null)}
          onBookingSuccess={onBookingSuccess}
        />
      )}
    </section>
  );
}
