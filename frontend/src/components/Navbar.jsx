export default function Navbar({
  user,
  currentPath,
  onNavigate,
  onLogout,
  theme = "light",
  onThemeChange,
}) {
  const initial = user?.name?.trim()?.[0]?.toUpperCase() || "U";

  const navItems = [
    { path: "/", label: "Home" },
    { path: "/events", label: "Events" },
    { path: "/bookings", label: "My Bookings" },
  ];

  if (user?.role === "ADMIN") {
    navItems.push({ path: "/admin", label: "Admin Panel" });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-nav)] backdrop-blur">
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
                      ? "border-[var(--accent)] text-[var(--accent)]"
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
          <div
            role="group"
            aria-label="Theme"
            className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 shadow-xs"
          >
            <button
              type="button"
              aria-label="Light theme"
              aria-pressed={theme === "light"}
              onClick={() => onThemeChange?.("light")}
              className={`inline-flex items-center gap-1 rounded-full px-2 sm:px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                theme === "light"
                  ? "bg-[var(--accent)] text-[var(--accent-text)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <svg
                aria-hidden="true"
                width="13"
                height="13"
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
              <span className="hidden sm:inline">Light</span>
            </button>
            <button
              type="button"
              aria-label="Dark theme"
              aria-pressed={theme === "dark"}
              onClick={() => onThemeChange?.("dark")}
              className={`inline-flex items-center gap-1 rounded-full px-2 sm:px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                theme === "dark"
                  ? "bg-[var(--accent)] text-[var(--accent-text)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <svg
                aria-hidden="true"
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
              <span className="hidden sm:inline">Dark</span>
            </button>
          </div>

          {user && (
            <>
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-pill)] px-2.5 py-1">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--bg-danger-soft)] text-xs font-extrabold text-[var(--accent)]">
                  {initial}
                </span>
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {user.name}
                </span>
              </div>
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
