import { useRef, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useScrollReveal } from "../hooks/useGsapAnimations.js";
import {
  formatCurrency,
  formatEventDate,
  isEventStarted,
} from "../utils/format.js";

export default function MyBookings({ bookings, loading, token, onUpdated }) {
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState("");

  const listRef = useRef(null);
  const bookingsSignature = bookings.map((b) => `${b.id}:${b.status}`).join(",");
  useScrollReveal(
    listRef,
    ".ticket-slot",
    ".booking-card",
    loading ? "" : bookingsSignature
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
    return <p className="text-sm text-[#5C5B57]">Loading your bookings...</p>;
  }

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-extrabold tracking-tight text-[#1E1E1E]">
          My Bookings
        </h2>
        <span className="text-xs font-semibold text-[#5C5B57]">
          {bookings.length} pass(es)
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-[#C82323]/30 bg-[#C82323]/10 px-4 py-3 text-sm text-[#a91c1c]">
          {error}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="surface-card p-8 text-center text-sm text-[#5C5B57]">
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
                <div className="absolute inset-y-0 left-0 w-1.5 bg-[#C82323]" />

                <div className="space-y-1 pl-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#1E1E1E]">
                      {booking.event_name}
                    </span>
                    <span className="text-xs font-mono text-[#787670]">
                      ({booking.event_code})
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                        booking.status === "CONFIRMED"
                          ? "bg-[#1B7A43]/10 text-[#1B7A43] border-[#1B7A43]/25"
                          : "bg-[#1E1E1E]/8 text-[#5C5B57] border-[#1E1E1E]/15"
                      }`}
                    >
                      {booking.status}
                    </span>
                    {eventStarted && booking.status === "CONFIRMED" && (
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 border border-amber-200">
                        Event Started
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#5C5B57]">
                    {booking.venue} • {formatEventDate(booking.date_time)}
                  </p>
                  <p className="text-xs text-[#787670]">
                    Tickets:{" "}
                    <strong className="text-[#1E1E1E]">
                      {booking.tickets}
                    </strong>{" "}
                    • Total:{" "}
                    <strong className="text-[#1E1E1E]">
                      {formatCurrency(booking.total_price)}
                    </strong>
                  </p>
                </div>

                {canCancel && (
                  <div className="sm:border-l sm:border-dashed sm:border-[#1E1E1E]/15 sm:pl-5">
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-xl border border-[#C82323]/40 bg-[#C82323]/10 px-4 py-2 text-sm font-semibold text-[#C82323] hover:bg-[#C82323] hover:text-[#F8F7F2] disabled:opacity-50 transition cursor-pointer"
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
