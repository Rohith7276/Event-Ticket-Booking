import { useEffect, useRef } from "react";
import gsap from "gsap";

export default function Navbar({
  user,
  currentPath,
  onNavigate,
  onLogout,
  theme = "light",
  onThemeChange,
}) {
  const initial = user?.name?.trim()?.[0]?.toUpperCase() || "U";
  const btnRef = useRef(null);
  const iconRef = useRef(null);
  const hasToggledRef = useRef(false);

  const isAdmin = user?.role === "ADMIN";
  const navItems = isAdmin
    ? [
        { path: "/", label: "Home" },
        { path: "/events", label: "Events" },
        { path: "/admin", label: "Admin Panel" },
      ]
    : [
        { path: "/", label: "Home" },
        { path: "/events", label: "Events" },
        { path: "/bookings", label: "My Bookings" },
      ];

  useEffect(() => {
    if (!hasToggledRef.current) return;
    hasToggledRef.current = false;

    const ctx = gsap.context(() => {
      if (iconRef.current) {
        gsap.fromTo(
          iconRef.current,
          { rotate: theme === "dark" ? -110 : 110, scale: 0.45, opacity: 0.3 },
          {
            rotate: 0,
            scale: 1,
            opacity: 1,
            duration: 0.42,
            ease: "back.out(1.8)",
          }
        );
      }
      if (btnRef.current) {
        gsap.fromTo(
          btnRef.current,
          { scale: 0.86 },
          { scale: 1, duration: 0.3, ease: "back.out(2)" }
        );
      }
    });

    return () => ctx.revert();
  }, [theme]);

  const handleToggleTheme = () => {
    hasToggledRef.current = true;
    onThemeChange?.(theme === "dark" ? "light" : "dark");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-nav)] bg-[var(--bg-nav)] backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate("/")}
          className="flex items-center gap-2.5 cursor-pointer shrink-0"
        >
          <svg
            viewBox="0 0 64 44"
            width="34"
            height="24"
            aria-label="Event Ticket Booking logo"
            className="shrink-0"
          >
            <path
              d="M 4,4 H 60 V 15 A 6.5,6.5 0 0,0 60,29 V 40 H 4 V 29 A 6.5,6.5 0 0,0 4,15 Z"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="4.2"
              strokeLinejoin="round"
            />
            <line
              x1="43"
              y1="10"
              x2="43"
              y2="34"
              stroke="var(--accent)"
              strokeWidth="2.6"
              strokeDasharray="3.2 3.2"
              strokeLinecap="round"
            />
            <line
              x1="15"
              y1="17"
              x2="34"
              y2="17"
              stroke="var(--accent)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <line
              x1="15"
              y1="27"
              x2="29"
              y2="27"
              stroke="var(--accent)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </svg>
          <h1 className="text-lg font-extrabold tracking-tight text-[var(--text-primary)]">
            Event Ticket Booking
          </h1>
        </button>

        {user && (
          <nav
            aria-label="Primary"
            className="flex items-center gap-5 sm:gap-7 h-full overflow-x-auto"
          >
            {navItems.map((item) => {
              const isActive = currentPath === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => onNavigate(item.path)}
                  className={`relative h-full inline-flex items-center text-sm font-semibold whitespace-nowrap transition cursor-pointer border-b-2 ${
                    isActive
                      ? "border-[#C82323] dark:border-[#E03E3E] text-[#C82323] dark:text-[#E03E3E]"
                      : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            ref={btnRef}
            type="button"
            onClick={handleToggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
            }
            aria-pressed={theme === "dark"}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-[border-color,color,background-color] duration-200 cursor-pointer ${
              theme === "dark"
                ? "border-[var(--brand-primary)] bg-[var(--bg-elevated)] text-[var(--brand-primary)] hover:bg-[var(--brand-tint)]"
                : "border-[var(--border-editorial)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
            }`}
          >
            <span
              ref={iconRef}
              className="inline-flex items-center justify-center"
            >
              {theme === "dark" ? (
                <svg
                  data-testid="theme-icon-moon"
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
              ) : (
                <svg
                  data-testid="theme-icon-sun"
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2" />
                  <path d="M12 20v2" />
                  <path d="m4.93 4.93 1.41 1.41" />
                  <path d="m17.66 17.66 1.41 1.41" />
                  <path d="M2 12h2" />
                  <path d="M20 12h2" />
                  <path d="m6.34 17.66-1.41 1.41" />
                  <path d="m19.07 4.93-1.41 1.41" />
                </svg>
              )}
            </span>
          </button>

          {user && (
            <>
              <button
                type="button"
                onClick={() => onNavigate("/profile")}
                aria-label={`Profile (${user.name})`}
                className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 transition cursor-pointer ${
                  currentPath === "/profile"
                    ? "border-[var(--brand-primary)] bg-[var(--brand-tint)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-pill)] hover:border-[var(--brand-primary)]"
                }`}
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--bg-danger-soft)] text-xs font-extrabold text-[var(--accent)]">
                  {initial}
                </span>
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {user.name}
                </span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Logout"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--accent)] transition cursor-pointer"
              >
                <svg
                  aria-hidden="true"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span>Logout</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
