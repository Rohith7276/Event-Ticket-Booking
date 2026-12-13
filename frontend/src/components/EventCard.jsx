import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  formatCurrency,
  formatDuration,
  formatEventDate,
  isEventStarted,
} from "../utils/format.js";

export default function EventCard({
  event,
  ticketCount,
  onCountChange,
  onBook,
  onSelect,
  indexLabel,
  isBooking,
  isAdmin = false,
  onManage,
}) {
  const soldOut = event.seats_available <= 0;
  const hasStarted = isEventStarted(event.date_time);
  const bookingDisabled = soldOut || hasStarted;

  const slotRef = useRef(null);
  const tiltRef = useRef(null);
  const stubRef = useRef(null);
  const hoveredRef = useRef(false);

  const [zActive, setZActive] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [showcaseOpen, setShowcaseOpen] = useState(false);

  useEffect(() => {
    const tiltEl = tiltRef.current;
    const stubEl = stubRef.current;
    return () => {
      if (tiltEl) gsap.killTweensOf(tiltEl);
      if (stubEl) gsap.killTweensOf(stubEl);
    };
  }, []);

  useEffect(() => {
    if (!showcaseOpen || !stubRef.current) return;
    const tween = gsap.fromTo(
      stubRef.current,
      { y: 0, scale: 0.95, rotation: 0, opacity: 0 },
      {
        y: 70,
        scale: 1.01,
        rotation: -1.4,
        opacity: 1,
        duration: 0.28,
        ease: "power3.out",
      }
    );
    return () => tween.kill();
  }, [showcaseOpen]);

  const handleMouseEnter = () => {
    hoveredRef.current = true;
    setZActive(true);
    setIsZoomed(true);
    if (!tiltRef.current) return;

    if (stubRef.current) {
      gsap.killTweensOf(stubRef.current);
    }

    gsap.to(tiltRef.current, {
      scale: 1.04,
      y: -6,
      rotateX: 2.5,
      rotateY: -3.5,
      transformPerspective: 900,
      duration: 0.22,
      ease: "power2.out",
      overwrite: "auto",
      onComplete: () => {
        if (hoveredRef.current) {
          setShowcaseOpen(true);
        }
      },
    });
  };

  const handleMouseMove = (e) => {
    if (!hoveredRef.current || !slotRef.current || !tiltRef.current) return;
    const rect = slotRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;

    gsap.to(tiltRef.current, {
      rotateX: Math.max(-6, Math.min(6, -normY * 10)),
      rotateY: Math.max(-7, Math.min(7, normX * 12)),
      transformPerspective: 900,
      duration: 0.2,
      ease: "power2.out",
      overwrite: "auto",
    });
  };

  const handleMouseLeave = () => {
    hoveredRef.current = false;
    setIsZoomed(false);

    if (tiltRef.current) {
      gsap.to(tiltRef.current, {
        scale: 1,
        y: 0,
        rotateX: 0,
        rotateY: 0,
        duration: 0.22,
        ease: "power2.out",
        overwrite: true,
      });
    }

    if (showcaseOpen && stubRef.current) {
      gsap.to(stubRef.current, {
        y: 0,
        scale: 0.95,
        rotation: 0,
        opacity: 0,
        duration: 0.18,
        ease: "power2.in",
        overwrite: true,
        onComplete: () => {
          if (!hoveredRef.current) {
            setShowcaseOpen(false);
            setZActive(false);
          }
        },
      });
    } else {
      setShowcaseOpen(false);
      setZActive(false);
    }
  };

  const organizer = event.organizer?.trim() || "Event Ticket Booking Official";
  const durationLabel = formatDuration(event.duration_minutes ?? 120);

  return (
    <div
      ref={slotRef}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`ticket-slot relative h-full ${zActive ? "z-20" : "z-0"}`}
    >
      {showcaseOpen && (
        <div
          ref={stubRef}
          className="ticket-showcase-stub absolute inset-x-1.5 bottom-0 z-0 rounded-b-[20px] rounded-t-xl border border-[var(--border-accent-soft)] bg-[var(--bg-surface)] px-4 pb-3 pt-7 shadow-lg"
        >
          <div className="flex items-center justify-between gap-2 border-t border-dashed border-[var(--border-dashed)] pt-2">
            <span className="rounded-full bg-[var(--bg-danger-soft)] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--accent)]">
              Showcase Pass
            </span>
            <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
              {organizer} • {durationLabel}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="truncate text-[var(--text-muted)]">
              {event.description?.trim() ||
                `${event.category} live at ${event.venue}`}
            </span>
            <button
              type="button"
              onClick={() => onSelect?.(event)}
              className="shrink-0 rounded-full px-2 py-0.5 font-bold text-[var(--accent)] hover:bg-[var(--bg-danger-soft)] transition cursor-pointer"
            >
              Details &rarr;
            </button>
          </div>
        </div>
      )}

      <div className="event-card relative z-10 h-full">
        <article
          ref={tiltRef}
          style={{ transformStyle: "preserve-3d" }}
          className={`ticket-tilt-layer surface-card relative flex h-full flex-col justify-between p-5 border border-[var(--border-subtle)] hover:border-[var(--border-accent)] transition-[box-shadow,border-color] duration-300 ease-out space-y-4 overflow-hidden ${
            isZoomed ? "ticket-zoomed-shadow" : ""
          }`}
        >
          <div className="absolute inset-x-0 top-0 h-[3px] bg-[var(--brand-primary)]" />

          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-[var(--brand-tint)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand-tint-text)] border border-[var(--border-accent-soft)]">
                {event.category}
              </span>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                {indexLabel
                  ? `${indexLabel} • ${event.event_code}`
                  : event.event_code}
              </span>
            </div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              {event.name}
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">{event.venue}</p>
            <p className="text-xs font-medium text-[var(--text-muted)]">
              {formatEventDate(event.date_time)}
            </p>
          </div>

          <div className="relative space-y-3 pt-4 border-t border-dashed border-[var(--border-dashed)]">
            <span
              aria-hidden="true"
              className="absolute -left-7.5 -top-2.5 h-5 w-5 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
            />
            <span
              aria-hidden="true"
              className="absolute -right-7.5 -top-2.5 h-5 w-5 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
            />

            <div className="flex items-center justify-between text-sm">
              <span className="font-bold text-[var(--text-primary)]">
                {formatCurrency(event.ticket_price)} / ticket
              </span>
              <span
                className={`text-xs font-semibold ${
                  bookingDisabled
                    ? "text-[var(--accent)]"
                    : "text-[var(--text-success)]"
                }`}
              >
                {hasStarted
                  ? "Event Started"
                  : soldOut
                    ? "Sold Out"
                    : `${event.seats_available} seats left`}
              </span>
            </div>

            {isAdmin ? (
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Admin View
                </span>
                <button
                  type="button"
                  onClick={() => onManage?.(event)}
                  className="rounded-lg border border-[var(--border-accent-soft)] bg-[var(--bg-danger-soft)] px-3 py-2 text-xs font-bold text-[#C82323] dark:text-[#E03E3E] hover:bg-[#C82323] dark:hover:bg-[#E03E3E] hover:text-white transition cursor-pointer"
                >
                  Manage Event &rarr;
                </button>
              </div>
            ) : bookingDisabled ? (
              <button
                type="button"
                disabled
                className="w-full rounded-lg border border-[var(--border-disabled)] bg-[var(--bg-disabled)] px-3 py-2.5 text-sm font-semibold text-[var(--text-muted)] cursor-not-allowed"
              >
                {hasStarted ? "Event Started" : "Sold Out"}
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
    </div>
  );
}
