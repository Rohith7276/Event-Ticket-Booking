export default function Navbar({ user, currentPath, onNavigate, onLogout }) {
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
    <header className="sticky top-0 z-30 border-b border-[#1E1E1E]/8 bg-[#F8F7F2]/95 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between gap-4">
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
              stroke="#C82323"
              strokeWidth="4.2"
              strokeLinejoin="round"
            />
            <line
              x1="43"
              y1="10"
              x2="43"
              y2="34"
              stroke="#C82323"
              strokeWidth="2.6"
              strokeDasharray="3.2 3.2"
              strokeLinecap="round"
            />
            <line
              x1="15"
              y1="17"
              x2="34"
              y2="17"
              stroke="#C82323"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <line
              x1="15"
              y1="27"
              x2="29"
              y2="27"
              stroke="#C82323"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </svg>
          <h1 className="text-lg font-extrabold tracking-tight text-[#1E1E1E]">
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
                      ? "border-[#C82323] text-[#C82323]"
                      : "border-transparent text-[#5C5B57] hover:text-[#1E1E1E]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}

        {user && (
          <div className="flex items-center gap-3 shrink-0">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#1E1E1E]/10 bg-white/70 px-2.5 py-1">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#C82323]/12 text-xs font-extrabold text-[#C82323]">
                {initial}
              </span>
              <span className="text-xs font-semibold text-[#1E1E1E]">
                {user.name}
              </span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Logout"
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#5C5B57] hover:bg-[#1E1E1E]/5 hover:text-[#C82323] transition cursor-pointer"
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
          </div>
        )}
      </div>
    </header>
  );
}
