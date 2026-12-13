import { useCallback, useEffect, useRef, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { apiRequest } from "./api/client.js";
import ticketLogo from "./assets/ticket-logo.png";
import { useHeroReveal, usePanelEntrance } from "./hooks/useGsapAnimations.js";
import { applyTheme, loadStoredTheme, normalizeTheme } from "./utils/theme.js";
import Navbar from "./components/Navbar.jsx";
import AuthModal from "./components/AuthModal.jsx";
import HomePage from "./components/HomePage.jsx";
import EventsDashboard from "./components/EventsDashboard.jsx";
import MyBookings from "./components/MyBookings.jsx";
import AdminPanel from "./components/AdminPanel.jsx";
import ProfilePage from "./components/ProfilePage.jsx";

const VALID_ROUTES = new Set(["/", "/events", "/bookings", "/admin", "/profile"]);

function getNormalizedPath() {
  if (typeof window === "undefined") return "/";
  const path = window.location.pathname || "/";
  return VALID_ROUTES.has(path) ? path : "/";
}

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
  const initialPath = getNormalizedPath();
  const [token, setToken] = useState(initial.token);
  const [user, setUser] = useState(initial.user);
  const [currentPath, setCurrentPath] = useState(initialPath);
  const [theme, setTheme] = useState(loadStoredTheme);

  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(
    () => Boolean(initial.token && initial.user)
  );
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(
    () =>
      Boolean(
        initial.token &&
          initial.user &&
          (initialPath === "/bookings" || initialPath === "/profile")
      )
  );
  const heroRef = useRef(null);
  const routePanelRef = useRef(null);
  const activeSearchFiltersRef = useRef(null);

  useHeroReveal(heroRef, !user || !token, theme);
  usePanelEntrance(routePanelRef, user && token ? `${currentPath}:${theme}` : null);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const handleThemeChange = useCallback((nextTheme) => {
    setTheme(normalizeTheme(nextTheme));
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(getNormalizedPath());
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback(
    (nextPath) => {
      const target = VALID_ROUTES.has(nextPath) ? nextPath : "/";
      activeSearchFiltersRef.current = null;
      if (target === "/events" || target === "/" || target === "/admin") {
        setEventsLoading(true);
      }
      if (target === "/bookings" || target === "/profile") {
        setBookingsLoading(true);
      }
      if (typeof window !== "undefined") {
        if (window.location.pathname !== target) {
          window.history.pushState({}, "", target);
        }
        window.scrollTo?.(0, 0);
      }
      setCurrentPath(target);
    },
    []
  );

  const fetchEvents = useCallback(
    async (authToken = token, includePast = false) => {
      if (!authToken) {
        setEvents([]);
        return;
      }
      setEventsLoading(true);
      try {
        const path = includePast
          ? "/api/events?includePast=true"
          : "/api/events";
        const data = await apiRequest(path, { token: authToken });
        setEvents(data.events || []);
      } catch (err) {
        toast.error(err.message);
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
        activeSearchFiltersRef.current = null;
        return fetchEvents(token, false);
      }

      activeSearchFiltersRef.current = { q, category, venue, from, to, minPrice, maxPrice };
      setEventsLoading(true);
      try {
        const data = await apiRequest(`/api/events/search?${qs}`, { token });
        setEvents(data.events || []);
      } catch (err) {
        toast.error(err.message);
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
      toast.error(err.message);
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!token) {
      return;
    }
    let cancelled = false;
    const includePast = currentPath === "/admin" && user?.role === "ADMIN";
    const path = includePast ? "/api/events?includePast=true" : "/api/events";

    apiRequest(path, { token })
      .then((data) => {
        if (!cancelled) {
          setEvents(data.events || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(err.message);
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
  }, [token, currentPath, user?.role]);

  useEffect(() => {
    if ((currentPath !== "/bookings" && currentPath !== "/profile") || !token) {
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
          toast.error(err.message);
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
  }, [currentPath, token]);

  const handleAuthenticated = (newToken, newUser) => {
    setEventsLoading(true);
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem("tb_token", newToken);
    localStorage.setItem("tb_user", JSON.stringify(newUser));
    navigate("/");
  };

  const handleLogout = () => {
    activeSearchFiltersRef.current = null;
    setToken("");
    setUser(null);
    setEvents([]);
    setBookings([]);
    navigate("/");
    localStorage.removeItem("tb_token");
    localStorage.removeItem("tb_user");
    toast.success("Signed out.");
  };

  const handleUserLoaded = useCallback((freshUser) => {
    setUser(freshUser);
    try {
      localStorage.setItem("tb_user", JSON.stringify(freshUser));
    } catch {
      // Ignore storage errors cleanly.
    }
  }, []);

  const activeRoute =
    currentPath === "/admin" && user?.role !== "ADMIN" ? "/" : currentPath;

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      <Toaster
        position="top-right"
        gutter={10}
        containerStyle={{ zIndex: 9999 }}
        toastOptions={{
          duration: 3800,
          style: {
            background: "var(--bg-surface)",
            color: "var(--text-primary)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "14px",
            boxShadow: "var(--shadow-card-hover)",
            fontSize: "0.875rem",
            fontWeight: "600",
          },
          success: {
            iconTheme: {
              primary: "var(--status-green)",
              secondary: "#FFFFFF",
            },
          },
          error: {
            iconTheme: {
              primary: "var(--accent)",
              secondary: "#FFFFFF",
            },
          },
        }}
      />
      <Navbar
        user={user}
        currentPath={activeRoute}
        onNavigate={navigate}
        onLogout={handleLogout}
        theme={theme}
        onThemeChange={handleThemeChange}
      />

      <main className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        {!user || !token ? (
          <section
            ref={heroRef}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center py-6"
          >
            <div className="lg:col-span-7 space-y-6">
              <span className="hero-reveal inline-flex items-center gap-2 rounded-full border border-[var(--border-accent-soft)] bg-[var(--bg-danger-soft)] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                Real-Time Seat Reservations
              </span>
              <h2 className="hero-reveal font-anton text-4xl sm:text-6xl tracking-wide text-[var(--text-primary)] leading-[1.06]">
                Discover concerts, conferences, sports, and live theatre.
              </h2>
              <p className="hero-reveal font-instrument-serif text-xl sm:text-2xl text-[var(--text-secondary)] leading-snug max-w-xl">
                Sign in or create an account to browse live upcoming events,
                filter by category, venue, date, or price in ₹, and reserve
                seats with instant confirmation.
              </p>

              <div className="hero-reveal hero-ticket-float surface-card max-w-md p-5">
                <div className="flex items-center justify-between gap-4 pb-3 border-b border-dashed border-[var(--border-dashed)]">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={ticketLogo}
                      alt=""
                      className="h-6 w-auto object-contain"
                    />
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                      Instant Pass
                    </span>
                  </div>
                  <span className="text-xs font-mono text-[var(--text-muted)]">
                    LIVE SEATS
                  </span>
                </div>
                <div className="pt-3 flex flex-wrap gap-2 text-xs font-medium text-[var(--text-secondary)]">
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

            <div className="hero-reveal lg:col-span-5 flex justify-center lg:justify-end">
              <AuthModal inline onAuthenticated={handleAuthenticated} />
            </div>
          </section>
        ) : (
          <div ref={routePanelRef}>
            {activeRoute === "/" && (
              <HomePage
                events={events}
                loading={eventsLoading}
                token={token}
                theme={theme}
                onNavigate={navigate}
                onBookingSuccess={() => {
                  fetchEvents(token, false);
                  fetchBookings(token);
                }}
              />
            )}

            {activeRoute === "/events" && (
              <EventsDashboard
                events={events}
                loading={eventsLoading}
                token={token}
                theme={theme}
                onSearch={searchEvents}
                onResetSearch={() => {
                  activeSearchFiltersRef.current = null;
                  fetchEvents(token, false);
                }}
                onBookingSuccess={() => {
                  if (activeSearchFiltersRef.current) {
                    searchEvents(activeSearchFiltersRef.current);
                  } else {
                    fetchEvents(token, false);
                  }
                  fetchBookings(token);
                }}
              />
            )}

            {activeRoute === "/bookings" && (
              <MyBookings
                bookings={bookings}
                loading={bookingsLoading}
                token={token}
                theme={theme}
                onUpdated={() => {
                  fetchBookings(token);
                  fetchEvents(token, false);
                }}
              />
            )}

            {activeRoute === "/profile" && (
              <ProfilePage
                user={user}
                token={token}
                bookings={bookings}
                bookingsLoading={bookingsLoading}
                theme={theme}
                onThemeChange={handleThemeChange}
                onNavigate={navigate}
                onLogout={handleLogout}
                onUserLoaded={handleUserLoaded}
              />
            )}

            {activeRoute === "/admin" && user.role === "ADMIN" && (
              <AdminPanel
                events={events}
                token={token}
                theme={theme}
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
