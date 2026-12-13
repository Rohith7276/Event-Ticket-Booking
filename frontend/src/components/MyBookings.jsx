import { useState } from "react";
import { apiRequest } from "../api/client.js";
import {
  formatCurrency,
  formatEventDate,
  isEventStarted,
} from "../utils/format.js";

export default function MyBookings({ bookings, loading, token, onUpdated }) {
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState("");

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
    return <p className="text-sm text-slate-400">Loading your bookings...</p>;
  }

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold text-white">My Bookings</h2>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
          You have no bookings yet.
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => {
            const eventStarted = isEventStarted(booking.date_time);
            const canCancel = booking.status === "CONFIRMED" && !eventStarted;

            return (
              <div
                key={booking.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white">
                      {booking.event_name}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      ({booking.event_code})
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        booking.status === "CONFIRMED"
                          ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                          : "bg-slate-700/50 text-slate-300 border border-slate-600"
                      }`}
                    >
                      {booking.status}
                    </span>
                    {eventStarted && booking.status === "CONFIRMED" && (
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-300 border border-amber-500/30">
                        Event Started
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-400">
                    {booking.venue} • {formatEventDate(booking.date_time)}
                  </p>
                  <p className="text-xs text-slate-300">
                    Tickets: <strong>{booking.tickets}</strong> • Total:{" "}
                    <strong>{formatCurrency(booking.total_price)}</strong>
                  </p>
                </div>

                {canCancel && (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => handleCancel(booking.id)}
                    className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-sm font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 transition cursor-pointer"
                  >
                    {cancellingId === booking.id ? "Cancelling..." : "Cancel"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
