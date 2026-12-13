import { useRef, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useScrollReveal } from "../hooks/useGsapAnimations.js";
import {
  formatCurrency,
  formatEventDate,
  isEventStarted,
} from "../utils/format.js";

export default function MyBookings({
  bookings,
  loading,
  token,
  theme = "light",
  onUpdated,
}) {
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState("");

  const listRef = useRef(null);
  const bookingsSignature = bookings.map((b) => `${b.id}:${b.status}`).join(",");
  useScrollReveal(
    listRef,
    ".ticket-slot",
    ".booking-card",
    loading ? "" : `${bookingsSignature}|${theme}`
  );

  const handleCancel = async (bookingId) => {
    setCancellingId(bookingId);
    setError("");
    try {
      await apiRequest(`/api/bookings/${bookingId}/cancel`, {
        method: "POST",
        token,
      });
      onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return <p className="text-sm text-[var(--text-secondary)]">Loading your bookings...</p>;
  }

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
          My Bookings
        </h2>
        <span className="text-xs font-semibold text-[var(--text-secondary)]">
          {bookings.length} pass(es)
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-[var(--border-danger)] bg-[var(--bg-danger-soft)] px-4 py-3 text-sm text-[var(--text-danger)]">
          {error}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="surface-card p-8 text-center text-sm text-[var(--text-secondary)]">
          You have no bookings yet.
        </div>
      ) : (
        <div ref={listRef} className="space-y-3">
          {bookings.map((booking) => {
            const eventStarted = isEventStarted(booking.date_time);
            const canCancel = booking.status === "CONFIRMED" && !eventStarted;

            return (
              <div key={booking.id} className="ticket-slot">
                <div className="booking-card surface-card relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 overflow-hidden">
                <div className="absolute inset-y-0 left-0 w-1.5 bg-[var(--accent)]" />

                <div className="space-y-1 pl-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[var(--text-primary)]">
                      {booking.event_name}
                    </span>
                    <span className="text-xs font-mono text-[var(--text-muted)]">
                      ({booking.event_code})
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                        booking.status === "CONFIRMED"
                          ? "bg-[var(--bg-success-soft)] text-[var(--text-success)] border-[var(--border-success)]"
                          : "bg-[var(--bg-neutral-badge)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
                      }`}
                    >
                      {booking.status}
                    </span>
                    {eventStarted && booking.status === "CONFIRMED" && (
                      <span className="rounded-full bg-[var(--bg-warning-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-warning)] border border-[var(--border-warning)]">
                        Event Started
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[var(--text-secondary)]">
                    {booking.venue} • {formatEventDate(booking.date_time)}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Tickets:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {booking.tickets}
                    </strong>{" "}
                    • Total:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {formatCurrency(booking.total_price)}
                    </strong>
                  </p>
                </div>

                {canCancel && (
                  <div className="sm:border-l sm:border-dashed sm:border-[var(--border-dashed)] sm:pl-5">
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-xl border border-[var(--border-danger)] bg-[var(--bg-danger-soft)] px-4 py-2 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-text)] disabled:opacity-50 transition cursor-pointer"
                    >
                      {cancellingId === booking.id ? "Cancelling..." : "Cancel"}
                    </button>
                  </div>
                )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
