import {
  formatCurrency,
  formatEventDate,
  isEventStarted,
} from "../utils/format.js";

export default function EventCard({
  event,
  ticketCount,
  onCountChange,
  onBook,
  onSelect,
  isBooking,
}) {
  const soldOut = event.seats_available <= 0;
  const hasStarted = isEventStarted(event.date_time);
  const bookingDisabled = soldOut || hasStarted;

  return (
    <div className="ticket-slot h-full">
      <article
        onClick={() => onSelect?.(event)}
        className={`event-card surface-card relative flex h-full flex-col justify-between p-5 hover:shadow-lg hover:border-[var(--accent)] transition-[box-shadow,border-color] duration-200 space-y-4 overflow-hidden ${
          onSelect ? "cursor-pointer" : ""
        }`}
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-[var(--accent)]" />

        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-[var(--bg-danger-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)] border border-[var(--border-accent-soft)]">
              {event.category}
            </span>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              {event.event_code}
            </span>
          </div>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">{event.name}</h3>
          <p className="text-sm text-[var(--text-secondary)]">{event.venue}</p>
          <p className="text-xs font-medium text-[var(--text-muted)]">
            {formatEventDate(event.date_time)}
          </p>
        </div>

        <div className="relative space-y-3 pt-4 border-t border-dashed border-[var(--border-dashed)]">
          <span
            aria-hidden="true"
            className="absolute -left-7.5 -top-2.5 h-5 w-5 rounded-full bg-[var(--bg-page)] border border-[var(--border-subtle)]"
          />
          <span
            aria-hidden="true"
            className="absolute -right-7.5 -top-2.5 h-5 w-5 rounded-full bg-[var(--bg-page)] border border-[var(--border-subtle)]"
          />

          <div className="flex items-center justify-between text-sm">
            <span className="font-bold text-[var(--text-primary)]">
              {formatCurrency(event.ticket_price)} / ticket
            </span>
            <span
              className={`text-xs font-semibold ${
                bookingDisabled ? "text-[var(--accent)]" : "text-[var(--text-success)]"
              }`}
            >
              {hasStarted
                ? "Started"
                : soldOut
                  ? "Sold Out"
                  : `${event.seats_available} seats left`}
            </span>
          </div>

          {bookingDisabled ? (
            <button
              type="button"
              disabled
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-lg bg-[var(--bg-disabled)] px-3 py-2.5 text-sm font-semibold text-[var(--text-muted)] cursor-not-allowed"
            >
              {hasStarted ? "Started" : "Sold Out"}
            </button>
          ) : (
            <div
              className="flex items-center gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              <input
                type="number"
                min={1}
                max={Math.max(1, event.seats_available)}
                value={ticketCount}
                onChange={(e) =>
                  onCountChange(Math.max(1, Number(e.target.value) || 1))
                }
                aria-label={`Tickets for ${event.name}`}
                className="theme-input w-20 rounded-lg px-2.5 py-2 text-sm"
              />
              <button
                type="button"
                disabled={isBooking}
                onClick={onBook}
                className="flex-1 rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition cursor-pointer"
              >
                {isBooking ? "Booking..." : "Book"}
              </button>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
