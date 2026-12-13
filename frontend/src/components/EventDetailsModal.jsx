import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "../api/client.js";
import { usePanelEntrance } from "../hooks/useGsapAnimations.js";
import {
  formatCurrency,
  formatDuration,
  formatEventDate,
  getCategoryBannerUrl,
  isEventStarted,
} from "../utils/format.js";
import { validatePositiveWholeNumber } from "../utils/validation.js";

export default function EventDetailsModal({
  event,
  token,
  initialTicketCount = 1,
  isAdmin = false,
  onManage,
  onEdit,
  onClose,
  onBookingSuccess,
}) {
  const [detail, setDetail] = useState(event);
  const [ticketCount, setTicketCount] = useState(
    Math.max(1, Number(initialTicketCount) || 1)
  );
  const [booking, setBooking] = useState(false);
  const [failedCustomImage, setFailedCustomImage] = useState(false);
  const panelRef = useRef(null);

  usePanelEntrance(panelRef, event?.id || null);

  useEffect(() => {
    if (!event?.id || !token) return;
    let cancelled = false;

    apiRequest(`/api/events/${event.id}`, { token })
      .then((res) => {
        if (!cancelled && res?.event) {
          setDetail((prev) => ({ ...prev, ...res.event }));
        }
      })
      .catch(() => {
        // Keep initial event payload if live refresh fails cleanly.
      });

    return () => {
      cancelled = true;
    };
  }, [event?.id, token]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (!detail) return null;

  const soldOut = Number(detail.seats_available) <= 0;
  const hasStarted = isEventStarted(detail.date_time);
  const bookingDisabled = soldOut || hasStarted;
  const maxSeats = Math.max(1, Number(detail.seats_available) || 1);
  const safeCount = Math.min(maxSeats, Math.max(1, Number(ticketCount) || 1));
  const bannerUrl = failedCustomImage
    ? getCategoryBannerUrl(detail.category)
    : getCategoryBannerUrl(detail.category, detail.image_url);
  const organizer =
    detail.organizer?.trim() || "Event Ticket Booking Official";
  const description =
    detail.description?.trim() ||
    "Reserve your seats now for instant pass confirmation and live venue admission.";
  const durationLabel = formatDuration(detail.duration_minutes ?? 120);

  const handleBookFromModal = async () => {
    const countError = validatePositiveWholeNumber(
      ticketCount,
      "Tickets",
      maxSeats
    );
    if (countError) {
      toast.error(countError);
      return;
    }

    setBooking(true);
    try {
      const res = await apiRequest(`/api/events/${detail.id}/book`, {
        method: "POST",
        token,
        body: { tickets: safeCount },
      });
      setDetail((prev) => ({
        ...prev,
        seats_available: Math.max(
          0,
          Number(prev.seats_available) - Number(res.booking?.tickets ?? safeCount)
        ),
      }));
      toast.success(
        `Booking confirmed for ${res.booking?.tickets ?? safeCount} ticket(s)! Total: ${formatCurrency(
          res.booking?.total_price ?? Number(detail.ticket_price) * safeCount
        )}`
      );
      onBookingSuccess?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBooking(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-details-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop)] backdrop-blur-xs p-4"
    >
      <div
        ref={panelRef}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-2xl"
      >
        <div className="relative h-48 sm:h-56 w-full overflow-hidden bg-[#1E1E1E]">
          <img
            src={bannerUrl}
            alt={`${detail.name} banner`}
            onError={() => setFailedCustomImage(true)}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-3.5 right-3.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-[#F8F7F2] hover:bg-[var(--accent)] transition cursor-pointer"
          >
            Close
          </button>

          <div className="absolute bottom-3.5 left-5 right-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-bold text-[#F8F7F2]">
                {detail.category}
              </span>
              <span className="rounded-full bg-black/55 px-2.5 py-1 text-xs font-mono text-[#F8F7F2]">
                {detail.event_code}
              </span>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                bookingDisabled
                  ? "bg-[var(--accent)] text-[#F8F7F2]"
                  : "bg-[#1B7A43] text-[#F8F7F2]"
              }`}
            >
              {hasStarted
                ? "Started"
                : soldOut
                  ? "Sold Out"
                  : `${detail.seats_available} seats left`}
            </span>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="space-y-1.5">
            <h2
              id="event-details-title"
              className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]"
            >
              {detail.name}
            </h2>
            <p className="text-sm font-medium text-[var(--text-secondary)]">
              Organized by{" "}
              <span className="font-semibold text-[var(--text-primary)]">
                {organizer}
              </span>
            </p>
          </div>

          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {description}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-xs">
            <div className="space-y-1">
              <span className="block font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Venue
              </span>
              <span className="block text-sm font-semibold text-[var(--text-primary)]">
                {detail.venue}
              </span>
            </div>
            <div className="space-y-1">
              <span className="block font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Date &amp; Time
              </span>
              <span className="block text-sm font-semibold text-[var(--text-primary)]">
                {formatEventDate(detail.date_time)}
              </span>
            </div>
            <div className="space-y-1">
              <span className="block font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Duration
              </span>
              <span className="block text-sm font-semibold text-[var(--text-primary)]">
                {durationLabel}
              </span>
            </div>
            <div className="space-y-1">
              <span className="block font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Ticket Price
              </span>
              <span className="block text-sm font-bold text-[var(--accent)]">
                {formatCurrency(detail.ticket_price)} / ticket
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-dashed border-[var(--border-dashed)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="block text-xs text-[var(--text-muted)]">
                {isAdmin
                  ? "Ticket Price"
                  : `Total (${safeCount} ${safeCount === 1 ? "ticket" : "tickets"})`}
              </span>
              <span className="text-xl font-extrabold text-[var(--text-primary)]">
                {formatCurrency(
                  isAdmin
                    ? Number(detail.ticket_price)
                    : Number(detail.ticket_price) * safeCount
                )}
              </span>
            </div>

            {isAdmin ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[var(--border-input)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition cursor-pointer"
                >
                  Close Preview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose?.();
                    (onEdit || onManage)?.(detail);
                  }}
                  className="rounded-xl bg-[#C82323] dark:bg-[#E03E3E] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition cursor-pointer"
                >
                  Edit Event &rarr;
                </button>
              </div>
            ) : bookingDisabled ? (
              <button
                type="button"
                disabled
                className="rounded-xl bg-[var(--bg-disabled)] px-6 py-2.5 text-sm font-semibold text-[var(--text-muted)] cursor-not-allowed"
              >
                {hasStarted ? "Event Started" : "Sold Out"}
              </button>
            ) : (
              <div className="flex items-center gap-2.5">
                <input
                  type="number"
                  min={1}
                  max={maxSeats}
                  value={safeCount}
                  onChange={(e) =>
                    setTicketCount(Math.max(1, Number(e.target.value) || 1))
                  }
                  aria-label={`Modal tickets for ${detail.name}`}
                  className="theme-input w-20 rounded-xl px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  disabled={booking}
                  onClick={handleBookFromModal}
                  className="rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition cursor-pointer"
                >
                  {booking
                    ? "Booking..."
                    : `Book ${safeCount} ${safeCount === 1 ? "Ticket" : "Tickets"}`}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
