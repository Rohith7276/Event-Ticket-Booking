import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { apiRequest } from "../api/client.js";
import {
  formatCurrency,
  formatEventDate,
  isEventStarted,
} from "../utils/format.js";

export default function ProfilePage({
  user,
  token,
  bookings,
  bookingsLoading,
  theme,
  onThemeChange,
  onNavigate,
  onLogout,
  onUserLoaded,
}) {
  const [profileUser, setProfileUser] = useState(user);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    apiRequest("/api/auth/me", { token })
      .then((res) => {
        if (!cancelled && res?.user) {
          setProfileUser(res.user);
          onUserLoaded?.(res.user);
        }
      })
      .catch(() => {
        // Keep stored user details if offline or partial mock.
      });

    return () => {
      cancelled = true;
    };
  }, [token, onUserLoaded]);

  useEffect(() => {
    if (!rootRef.current || !theme) return;
    const ctx = gsap.context(() => {
      const blocks = rootRef.current.querySelectorAll(".profile-reveal");
      if (blocks.length > 0) {
        gsap.fromTo(
          blocks,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            stagger: 0.08,
            ease: "power3.out",
          }
        );
      }
    }, rootRef);

    return () => ctx.revert();
  }, [theme]);

  const displayUser = profileUser || user;
  const initial = displayUser?.name?.trim()?.[0]?.toUpperCase() || "U";
  const isAdmin = displayUser?.role === "ADMIN";

  const confirmedBookings = bookings.filter((b) => b.status === "CONFIRMED");
  const totalTickets = confirmedBookings.reduce(
    (sum, b) => sum + (Number(b.tickets) || 0),
    0
  );
  const totalSpend = confirmedBookings.reduce(
    (sum, b) => sum + (Number(b.total_price) || 0),
    0
  );
  const upcomingConfirmed = confirmedBookings.filter(
    (b) => !isEventStarted(b.date_time)
  );
  const nextPass = upcomingConfirmed[0] || null;
  const recentBookings = bookings.slice(0, 4);

  return (
    <section
      ref={rootRef}
      className="editorial-dot-bg space-y-10 rounded-3xl p-1 sm:p-3 pb-12"
    >
      <div className="profile-reveal surface-card border border-[var(--border-editorial)] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-mono text-xs sm:text-sm font-bold uppercase tracking-widest text-[var(--text-primary)]">
            01 / PROFILE OVERVIEW
          </h2>
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-editorial)] bg-[var(--bg-elevated)] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--brand-tint-text)]">
            <span className="h-2 w-2 rounded-full bg-[var(--status-green)]" />
            {isAdmin ? "Admin Account" : "Verified Member"}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-accent-soft)] bg-[var(--brand-tint)] font-anton text-3xl text-[var(--brand-primary)]">
              {initial}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="font-anton text-3xl sm:text-4xl tracking-wide text-[var(--text-primary)]">
                  {displayUser?.name}
                </h3>
                <span className="rounded-full border border-[var(--border-editorial)] bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[var(--text-secondary)]">
                  {displayUser?.role || "USER"}
                </span>
              </div>
              <p className="font-mono text-sm text-[var(--text-secondary)]">
                {displayUser?.email}
              </p>
              {displayUser?.created_at && (
                <p className="font-mono text-xs text-[var(--text-muted)]">
                  Member since {formatEventDate(displayUser.created_at)}
                </p>
              )}
            </div>
          </div>

          {!isAdmin && (
            <div className="lg:col-span-5 grid grid-cols-3 border border-[var(--border-editorial)] bg-[var(--bg-elevated)] rounded-2xl divide-x divide-[var(--border-editorial)]">
              <div className="p-4">
                <span className="block font-anton text-2xl text-[var(--text-primary)]">
                  {confirmedBookings.length}
                </span>
                <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Confirmed
                </span>
              </div>
              <div className="p-4">
                <span className="block font-anton text-2xl text-[var(--status-green)]">
                  {totalTickets}
                </span>
                <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Tickets
                </span>
              </div>
              <div className="p-4">
                <span className="block font-instrument-serif italic text-2xl text-[var(--brand-primary)]">
                  {formatCurrency(totalSpend)}
                </span>
                <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Total Spend
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {!isAdmin && (
        <div className="profile-reveal lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-mono text-xs sm:text-sm font-bold uppercase tracking-widest text-[var(--text-primary)]">
              02 / RECENT PASSES
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("/bookings")}
              className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--brand-primary)] hover:text-[var(--brand-hover)] transition cursor-pointer"
            >
              Manage Passes &rarr;
            </button>
          </div>

          <div className="surface-card border border-[var(--border-editorial)] divide-y divide-[var(--border-subtle)] overflow-hidden">
            {bookingsLoading ? (
              <p className="p-6 text-sm text-[var(--text-secondary)]">
                Loading your recent booking activity...
              </p>
            ) : recentBookings.length === 0 ? (
              <div className="p-6 space-y-3 text-center">
                <p className="text-sm text-[var(--text-secondary)]">
                  You have not booked any event passes yet.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate("/events")}
                  className="rounded-[10px] bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-[var(--accent-text)] hover:bg-[var(--brand-hover)] transition cursor-pointer"
                >
                  Browse Events &rarr;
                </button>
              </div>
            ) : (
              recentBookings.map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[var(--text-primary)]">
                        {booking.event_name}
                      </span>
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        ({booking.event_code})
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {booking.venue} • {formatEventDate(booking.date_time)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                      {booking.tickets}x • {formatCurrency(booking.total_price)}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                        booking.status === "CONFIRMED"
                          ? "bg-[var(--bg-success-soft)] text-[var(--status-green)] border-[var(--border-success)]"
                          : "bg-[var(--bg-neutral-badge)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        )}

        <div
          className={`profile-reveal space-y-4 ${
            isAdmin ? "lg:col-span-12" : "lg:col-span-5"
          }`}
        >
          <h2 className="font-mono text-xs sm:text-sm font-bold uppercase tracking-widest text-[var(--text-primary)]">
            03 / ACCOUNT &amp; PREFERENCES
          </h2>

          <div className="surface-card border border-[var(--border-editorial)] p-5 space-y-5">
            {!isAdmin && nextPass && (
              <div className="rounded-xl border border-[var(--border-accent-soft)] bg-[var(--bg-elevated)] p-4 space-y-1.5">
                <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-[var(--brand-tint-text)]">
                  Next Upcoming Pass
                </span>
                <p className="font-bold text-sm text-[var(--text-primary)]">
                  {nextPass.event_name}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {nextPass.venue} • {formatEventDate(nextPass.date_time)}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3">
              <div>
                <span className="block text-xs font-bold text-[var(--text-primary)]">
                  Appearance Mode
                </span>
                <span className="block font-mono text-[11px] text-[var(--text-muted)]">
                  Current: {theme === "dark" ? "Dark" : "Light"}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onThemeChange?.(theme === "dark" ? "light" : "dark")
                }
                className="rounded-lg border border-[var(--border-editorial)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition cursor-pointer"
              >
                Use {theme === "dark" ? "Light" : "Dark"}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {!isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate("/events")}
                    className="rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-xs font-bold text-[var(--accent-text)] hover:bg-[var(--brand-hover)] transition cursor-pointer"
                  >
                    Browse Events &rarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("/bookings")}
                    className="rounded-xl border border-[var(--border-editorial)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition cursor-pointer"
                  >
                    My Bookings
                  </button>
                </>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate("/admin")}
                  className="sm:col-span-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-xs font-bold text-[var(--accent-text)] hover:bg-[var(--brand-hover)] transition cursor-pointer"
                >
                  Open Admin Panel
                </button>
              )}
              <button
                type="button"
                onClick={onLogout}
                className="sm:col-span-2 rounded-xl border border-[var(--border-danger)] bg-[var(--brand-tint)] px-4 py-2.5 text-xs font-bold text-[var(--brand-tint-text)] hover:bg-[var(--brand-primary)] hover:text-[var(--accent-text)] transition cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
