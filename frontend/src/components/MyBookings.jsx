import { useRef, useState } from "react";
import { apiRequest } from "../api/client.js";
import { useStaggerReveal } from "../hooks/useGsapAnimations.js";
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
  useStaggerReveal(listRef, ".booking-card", loading ? "" : bookingsSignature);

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
    return <p className="text-sm text-[#6E655E]">Loading your bookings...</p>;
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-[#1F1A17]">My Bookings</h2>
        <span className="text-xs font-medium text-[#6E655E]">
          {bookings.length} pass(es)
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-[#BB3333]/30 bg-[#BB3333]/10 px-4 py-3 text-sm text-[#9E2828]">
          {error}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E1D6] bg-white p-8 text-center text-sm text-[#6E655E]">
          You have no bookings yet.
        </div>
      ) : (
        <div ref={listRef} className="space-y-3">
          {bookings.map((booking) => {
            const eventStarted = isEventStarted(booking.date_time);
            const canCancel = booking.status === "CONFIRMED" && !eventStarted;

            return (
              <div
                key={booking.id}
                className="booking-card relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm overflow-hidden"
              >
                <div className="absolute inset-y-0 left-0 w-1.5 bg-[#BB3333]" />

                <div className="space-y-1 pl-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#1F1A17]">
                      {booking.event_name}
                    </span>
                    <span className="text-xs font-mono text-[#6E655E]">
                      ({booking.event_code})
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                        booking.status === "CONFIRMED"
                          ? "bg-[#1F7A4C]/10 text-[#1F7A4C] border-[#1F7A4C]/25"
                          : "bg-[#EFECE3] text-[#6E655E] border-[#D8D0C2]"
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
                  <p className="text-sm text-[#524A44]">
                    {booking.venue} • {formatEventDate(booking.date_time)}
                  </p>
                  <p className="text-xs text-[#6E655E]">
                    Tickets:{" "}
                    <strong className="text-[#1F1A17]">
                      {booking.tickets}
                    </strong>{" "}
                    • Total:{" "}
                    <strong className="text-[#1F1A17]">
                      {formatCurrency(booking.total_price)}
                    </strong>
                  </p>
                </div>

                {canCancel && (
                  <div className="sm:border-l sm:border-dashed sm:border-[#D8D0C2] sm:pl-5">
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-lg border border-[#BB3333]/40 bg-[#BB3333]/10 px-4 py-2 text-sm font-semibold text-[#BB3333] hover:bg-[#BB3333] hover:text-white disabled:opacity-50 transition cursor-pointer"
                    >
                      {cancellingId === booking.id ? "Cancelling..." : "Cancel"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
