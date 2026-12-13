import { useRef } from "react";
import ticketLogo from "../assets/ticket-logo.png";
import { useAuthChoreography } from "../hooks/useGsapAnimations.js";
import AuthModal from "./AuthModal.jsx";

export default function AuthPage({ theme = "light", onAuthenticated }) {
  const authRootRef = useRef(null);
  const samplePassRef = useRef(null);

  useAuthChoreography(authRootRef, samplePassRef, theme);

  return (
    <section
      ref={authRootRef}
      className="editorial-dot-bg rounded-3xl border border-[var(--border-editorial)] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
    >
      <div className="lg:col-span-7 space-y-6">
        <span className="auth-hero-stagger inline-flex items-center gap-2 rounded-full border border-[var(--border-success)] bg-[var(--bg-success-soft)] px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--status-green)]">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--status-green)] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--status-green)]" />
          </span>
          REAL-TIME SEAT RESERVATIONS
        </span>

        <h2 className="auth-hero-stagger font-anton auth-headline text-[var(--text-primary)]">
          Discover concerts, conferences, sports, and live theatre.
        </h2>

        <p className="auth-hero-stagger font-sans text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-xl">
          Sign in or create an account to browse live upcoming events, filter by
          category, venue, date, or price in ₹, and reserve seats with instant
          confirmation.
        </p>

        <div
          ref={samplePassRef}
          style={{ transformPerspective: 900 }}
          className="auth-hero-stagger relative max-w-lg rounded-[20px] bg-[var(--bg-surface)] border border-[var(--border-editorial)] border-t-[3px] border-t-[var(--brand-primary)] shadow-[var(--shadow-card-hover)] overflow-visible"
        >
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <img
                  src={ticketLogo}
                  alt=""
                  className="h-5 w-auto object-contain"
                />
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                  INSTANT DIGITAL PASS
                </span>
              </div>
              <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--text-muted)]">
                PASS-2026-VIP
              </span>
            </div>

            <div className="space-y-3">
              <p className="text-lg font-extrabold tracking-tight text-[var(--text-primary)]">
                Front-Row Access, Zero Double-Booking
              </p>
              <div className="flex flex-wrap gap-2 text-xs font-medium text-[var(--text-secondary)]">
                {["Concert", "Conference", "Sports", "Theatre"].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)] px-2.5 py-1"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="relative border-t border-dashed border-[var(--border-dashed)]">
            <span
              aria-hidden="true"
              className="absolute -left-2.5 -top-2.5 h-5 w-5 rounded-full bg-[var(--bg-canvas)] border-r border-[var(--border-editorial)]"
            />
            <span
              aria-hidden="true"
              className="absolute -right-2.5 -top-2.5 h-5 w-5 rounded-full bg-[var(--bg-canvas)] border-l border-[var(--border-editorial)]"
            />
            <div className="grid grid-cols-3 divide-x divide-[var(--border-editorial)] px-4 py-3.5 text-left">
              <div className="pr-3">
                <span className="block text-xs font-extrabold text-[var(--text-primary)]">
                  Atomic Lock
                </span>
                <span className="block text-[11px] text-[var(--text-muted)]">
                  Seat Reservation
                </span>
              </div>
              <div className="px-3">
                <span className="block text-xs font-extrabold text-[var(--brand-primary)]">
                  ₹399+
                </span>
                <span className="block text-[11px] text-[var(--text-muted)]">
                  Starting Price
                </span>
              </div>
              <div className="pl-3">
                <span className="block text-xs font-extrabold text-[var(--status-green)]">
                  Instant
                </span>
                <span className="block text-[11px] text-[var(--text-muted)]">
                  QR &amp; Booking Code
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-card-entrance lg:col-span-5 flex justify-center lg:justify-end">
        <AuthModal inline onAuthenticated={onAuthenticated} />
      </div>
    </section>
  );
}
