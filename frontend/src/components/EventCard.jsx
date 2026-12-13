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
  isBooking,
}) {
  const soldOut = event.seats_available <= 0;
  const hasStarted = isEventStarted(event.date_time);
  const bookingDisabled = soldOut || hasStarted;

  return (
    <div className="ticket-slot h-full">
      <article className="event-card surface-card relative flex h-full flex-col justify-between p-5 hover:shadow-lg hover:border-[#C82323]/35 transition-[box-shadow,border-color] duration-200 space-y-4 overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-1 bg-[#C82323]" />

        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-[#C82323]/10 px-2.5 py-0.5 text-xs font-semibold text-[#C82323] border border-[#C82323]/20">
              {event.category}
            </span>
            <span className="text-xs font-mono text-[#787670]">
              {event.event_code}
            </span>
          </div>
          <h3 className="text-lg font-bold text-[#1E1E1E]">{event.name}</h3>
          <p className="text-sm text-[#5C5B57]">{event.venue}</p>
          <p className="text-xs font-medium text-[#787670]">
            {formatEventDate(event.date_time)}
          </p>
        </div>

        <div className="relative space-y-3 pt-4 border-t border-dashed border-[#1E1E1E]/15">
          <span
            aria-hidden="true"
            className="absolute -left-7.5 -top-2.5 h-5 w-5 rounded-full bg-[#F8F7F2] border border-[#1E1E1E]/10"
          />
          <span
            aria-hidden="true"
            className="absolute -right-7.5 -top-2.5 h-5 w-5 rounded-full bg-[#F8F7F2] border border-[#1E1E1E]/10"
          />

          <div className="flex items-center justify-between text-sm">
            <span className="font-bold text-[#1E1E1E]">
              {formatCurrency(event.ticket_price)} / ticket
            </span>
            <span
              className={`text-xs font-semibold ${
                bookingDisabled ? "text-[#C82323]" : "text-[#1B7A43]"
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
              className="w-full rounded-lg bg-[#1E1E1E]/10 px-3 py-2.5 text-sm font-semibold text-[#787670] cursor-not-allowed"
            >
              {hasStarted ? "Started" : "Sold Out"}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={Math.max(1, event.seats_available)}
                value={ticketCount}
                onChange={(e) =>
                  onCountChange(Math.max(1, Number(e.target.value) || 1))
                }
                aria-label={`Tickets for ${event.name}`}
                className="w-20 rounded-lg border border-[#1E1E1E]/15 bg-[#F8F7F2] px-2.5 py-2 text-sm text-[#1E1E1E] focus:border-[#C82323] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                disabled={isBooking}
                onClick={onBook}
                className="flex-1 rounded-lg bg-[#C82323] px-3 py-2 text-sm font-semibold text-[#F8F7F2] hover:bg-[#a91c1c] disabled:opacity-60 transition cursor-pointer"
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
