import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "./api/client.js";
import ticketLogo from "./assets/ticket-logo.png";
import { useHeroReveal, usePanelEntrance } from "./hooks/useGsapAnimations.js";
import AuthModal from "./components/AuthModal.jsx";
import EventsDashboard from "./components/EventsDashboard.jsx";
import MyBookings from "./components/MyBookings.jsx";
import AdminPanel from "./components/AdminPanel.jsx";

function loadStoredAuth() {
  try {
    const token = localStorage.getItem("tb_token") || "";
    const rawUser = localStorage.getItem("tb_user");
    const user = rawUser ? JSON.parse(rawUser) : null;
    return { token, user };
  } catch {
    return { token: "", user: null };
  }
}

function App() {
  const initial = loadStoredAuth();
  const [token, setToken] = useState(initial.token);
  const [user, setUser] = useState(initial.user);
  const [activeTab, setActiveTab] = useState("events");

  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const heroRef = useRef(null);
  const tabPanelRef = useRef(null);

  useHeroReveal(heroRef, !user || !token);
  usePanelEntrance(tabPanelRef, user && token ? activeTab : null);

  const fetchEvents = useCallback(
    async (authToken = token, includePast = false) => {
      if (!authToken) {
        setEvents([]);
        return;
      }
      setEventsLoading(true);
      setApiError("");
      try {
        const path = includePast
          ? "/api/events?includePast=true"
          : "/api/events";
        const data = await apiRequest(path, { token: authToken });
        setEvents(data.events || []);
      } catch (err) {
        setApiError(err.message);
      } finally {
        setEventsLoading(false);
      }
    },
    [token]
  );

  const searchEvents = useCallback(
    async ({ q, category, venue, from, to, minPrice, maxPrice }) => {
      if (!token) return;
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (category) params.set("category", category);
      if (venue) params.set("venue", venue);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);

      const qs = params.toString();
      if (!qs) {
        return fetchEvents(token, false);
      }

      setEventsLoading(true);
      setApiError("");
      try {
        const data = await apiRequest(`/api/events/search?${qs}`, { token });
        setEvents(data.events || []);
      } catch (err) {
        setApiError(err.message);
      } finally {
        setEventsLoading(false);
      }
    },
    [fetchEvents, token]
  );

  const fetchBookings = useCallback(async (authToken) => {
    if (!authToken) {
      setBookings([]);
      return;
    }
    setBookingsLoading(true);
    try {
      const data = await apiRequest("/api/bookings/me", { token: authToken });
      setBookings(data.bookings || []);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!token) {
      return;
    }
    let cancelled = false;
    const includePast = activeTab === "admin" && user?.role === "ADMIN";
    const path = includePast ? "/api/events?includePast=true" : "/api/events";

    apiRequest(path, { token })
      .then((data) => {
        if (!cancelled) {
          setEvents(data.events || []);
          setApiError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setApiError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setEventsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, activeTab, user?.role]);

  useEffect(() => {
    if (activeTab !== "bookings" || !token) {
      return;
    }
    let cancelled = false;
    apiRequest("/api/bookings/me", { token })
      .then((data) => {
        if (!cancelled) {
          setBookings(data.bookings || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setApiError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setBookingsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab, token]);

  const handleAuthenticated = (newToken, newUser) => {
    setEventsLoading(true);
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem("tb_token", newToken);
    localStorage.setItem("tb_user", JSON.stringify(newUser));
  };

  const handleLogout = () => {
    setToken("");
    setUser(null);
    setEvents([]);
    setBookings([]);
    setActiveTab("events");
    localStorage.removeItem("tb_token");
    localStorage.removeItem("tb_user");
  };

  return (
    <div className="min-h-screen bg-[#F8F7F2] bg-[radial-gradient(circle_at_top_right,rgba(187,51,51,0.07),transparent_50%)] text-[#1F1A17]">
      <header className="border-b border-[#E6E1D6] bg-white/90 backdrop-blur sticky top-0 z-30 shadow-xs">
        <div className="mx-auto max-w-6xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={ticketLogo}
              alt="Event Ticket Booking logo"
              className="h-9 w-auto object-contain"
            />
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#1F1A17]">
                Event Ticket Booking
              </h1>
              <p className="text-xs text-[#6E655E]">
                Browse upcoming events &amp; book seats in real time
              </p>
            </div>
          </div>

          {user && (
            <nav className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEventsLoading(true);
                  setActiveTab("events");
                }}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition cursor-pointer ${
                  activeTab === "events"
                    ? "bg-[#BB3333] text-white shadow-sm"
                    : "text-[#524A44] hover:bg-[#EFECE3] hover:text-[#1F1A17]"
                }`}
              >
                Events
              </button>

              <button
                type="button"
                onClick={() => {
                  setBookingsLoading(true);
                  setActiveTab("bookings");
                }}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition cursor-pointer ${
                  activeTab === "bookings"
                    ? "bg-[#BB3333] text-white shadow-sm"
                    : "text-[#524A44] hover:bg-[#EFECE3] hover:text-[#1F1A17]"
                }`}
              >
                My Bookings
              </button>

              {user.role === "ADMIN" && (
                <button
                  type="button"
                  onClick={() => {
                    setEventsLoading(true);
                    setActiveTab("admin");
                  }}
                  className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition cursor-pointer ${
                    activeTab === "admin"
                      ? "bg-[#BB3333] text-white shadow-sm"
                      : "text-[#524A44] hover:bg-[#EFECE3] hover:text-[#1F1A17]"
                  }`}
                >
                  Admin Panel
                </button>
              )}

              <div className="flex items-center gap-2 pl-3 border-l border-[#E6E1D6]">
                <span className="text-xs font-medium text-[#524A44]">
                  {user.name}{" "}
                  <span className="rounded bg-[#BB3333]/10 border border-[#BB3333]/25 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#BB3333]">
                    {user.role}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-1.5 text-xs font-medium text-[#524A44] hover:border-[#BB3333] hover:text-[#BB3333] transition cursor-pointer"
                >
                  Logout
                </button>
              </div>
            </nav>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        {apiError && (
          <div className="rounded-xl border border-[#BB3333]/30 bg-[#BB3333]/10 px-4 py-3 text-sm text-[#9E2828]">
            {apiError}
          </div>
        )}

        {!user || !token ? (
          <section
            ref={heroRef}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center py-6"
          >
            <div className="lg:col-span-7 space-y-6">
              <span className="hero-reveal inline-flex items-center gap-2 rounded-full border border-[#BB3333]/30 bg-[#BB3333]/10 px-3.5 py-1 text-xs font-semibold text-[#BB3333]">
                <span className="h-2 w-2 rounded-full bg-[#BB3333]" />
                Real-Time Seat Reservations
              </span>
              <h2 className="hero-reveal text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1F1A17] leading-tight">
                Discover concerts, conferences, sports, and live theatre.
              </h2>
              <p className="hero-reveal text-base text-[#524A44] leading-relaxed max-w-xl">
                Sign in or create an account to browse live upcoming events,
                filter by category, venue, date, or price in ₹, and reserve
                seats with instant confirmation.
              </p>

              <div className="hero-reveal hero-ticket-float relative max-w-md rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-md">
                <div className="flex items-center justify-between gap-4 pb-3 border-b border-dashed border-[#D8D0C2]">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={ticketLogo}
                      alt=""
                      className="h-6 w-auto object-contain"
                    />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#BB3333]">
                      Instant Pass
                    </span>
                  </div>
                  <span className="text-xs font-mono text-[#6E655E]">
                    NO FEES • LIVE SEATS
                  </span>
                </div>
                <div className="pt-3 flex flex-wrap gap-2 text-xs font-medium text-[#524A44]">
                  {["Concert", "Conference", "Sports", "Theatre"].map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-[#F8F7F2] border border-[#E6E1D6] px-2.5 py-1"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="hero-reveal lg:col-span-5 flex justify-center lg:justify-end">
              <AuthModal inline onAuthenticated={handleAuthenticated} />
            </div>
          </section>
        ) : (
          <div ref={tabPanelRef}>
            {activeTab === "events" && (
              <EventsDashboard
                events={events}
                loading={eventsLoading}
                token={token}
                onSearch={searchEvents}
                onResetSearch={() => fetchEvents(token, false)}
                onBookingSuccess={() => {
                  fetchEvents(token, false);
                  fetchBookings(token);
                }}
              />
            )}

            {activeTab === "bookings" && (
              <MyBookings
                bookings={bookings}
                loading={bookingsLoading}
                token={token}
                onUpdated={() => {
                  fetchBookings(token);
                  fetchEvents(token, false);
                }}
              />
            )}

            {activeTab === "admin" && user.role === "ADMIN" && (
              <AdminPanel
                events={events}
                token={token}
                onRefresh={() => fetchEvents(token, true)}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
