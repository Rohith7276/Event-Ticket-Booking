import { useCallback, useEffect, useRef, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import { apiRequest } from "./api/client.js";
import { usePanelEntrance } from "./hooks/useGsapAnimations.js";
import { applyTheme, loadStoredTheme, normalizeTheme } from "./utils/theme.js";
import Navbar from "./components/Navbar.jsx";
import AuthPage from "./components/AuthPage.jsx";
import HomePage from "./components/HomePage.jsx";
import EventsDashboard from "./components/EventsDashboard.jsx";
import MyBookings from "./components/MyBookings.jsx";
import AdminPanel from "./components/AdminPanel.jsx";
import ProfilePage from "./components/ProfilePage.jsx";

const VALID_ROUTES = new Set(["/", "/events", "/bookings", "/admin", "/profile"]);
const USER_EVENTS_PAGE_SIZE = 50;
const ADMIN_EVENTS_PAGE_SIZE = 500;

function normalizePagination(data, page, limit) {
  const fallbackTotal = (data?.events || []).length;
  if (data?.pagination) {
    return data.pagination;
  }
  return {
    page,
    limit,
    totalItems: fallbackTotal,
    totalPages: Math.max(1, Math.ceil(fallbackTotal / limit)),
  };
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

function AppRoutes() {
  const initial = loadStoredAuth();
  const location = useLocation();
  const routerNavigate = useNavigate();
  const currentPath = VALID_ROUTES.has(location.pathname)
    ? location.pathname
    : "/";
  const [token, setToken] = useState(initial.token);
  const [user, setUser] = useState(initial.user);
  const [theme, setTheme] = useState(loadStoredTheme);

  const [events, setEvents] = useState([]);
  const [eventsPagination, setEventsPagination] = useState({
    page: 1,
    limit: USER_EVENTS_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  });
  const [eventsLoading, setEventsLoading] = useState(
    () => Boolean(initial.token && initial.user)
  );
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(
    () =>
      Boolean(
        initial.token &&
          initial.user &&
          (currentPath === "/bookings" || currentPath === "/profile")
      )
  );
  const routePanelRef = useRef(null);
  const activeSearchFiltersRef = useRef(null);

  usePanelEntrance(
    routePanelRef,
    user && token && currentPath !== "/admin" ? `${currentPath}:${theme}` : null
  );

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const handleThemeChange = useCallback((nextTheme) => {
    setTheme(normalizeTheme(nextTheme));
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
        window.scrollTo?.(0, 0);
      }
      routerNavigate(target);
    },
    [routerNavigate]
  );

  const fetchEvents = useCallback(
    async (
      authToken = token,
      includePast = false,
      page = 1,
      limit = includePast ? ADMIN_EVENTS_PAGE_SIZE : USER_EVENTS_PAGE_SIZE
    ) => {
      if (!authToken) {
        setEvents([]);
        setEventsPagination({
          page: 1,
          limit: USER_EVENTS_PAGE_SIZE,
          totalItems: 0,
          totalPages: 1,
        });
        return;
      }
      setEventsLoading(true);
      try {
        const params = new URLSearchParams();
        if (includePast) {
          params.set("includePast", "true");
        }
        params.set("page", String(page));
        params.set("limit", String(limit));
        const data = await apiRequest(`/api/events?${params.toString()}`, {
          token: authToken,
        });
        setEvents(data.events || []);
        setEventsPagination(normalizePagination(data, page, limit));
      } catch (err) {
        toast.error(err.message);
      } finally {
        setEventsLoading(false);
      }
    },
    [token]
  );

  const searchEvents = useCallback(
    async ({
      q,
      category,
      venue,
      from,
      to,
      minPrice,
      maxPrice,
      page = 1,
      limit = USER_EVENTS_PAGE_SIZE,
    }) => {
      if (!token) return;
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (category) params.set("category", category);
      if (venue) params.set("venue", venue);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);

      const hasFilters = Boolean(params.toString());
      if (!hasFilters) {
        activeSearchFiltersRef.current = null;
        return fetchEvents(token, false, page, limit);
      }

      activeSearchFiltersRef.current = {
        q,
        category,
        venue,
        from,
        to,
        minPrice,
        maxPrice,
        page,
        limit,
      };
      params.set("page", String(page));
      params.set("limit", String(limit));
      setEventsLoading(true);
      try {
        const data = await apiRequest(
          `/api/events/search?${params.toString()}`,
          { token }
        );
        setEvents(data.events || []);
        setEventsPagination(normalizePagination(data, page, limit));
      } catch (err) {
        toast.error(err.message);
      } finally {
        setEventsLoading(false);
      }
    },
    [fetchEvents, token]
  );

  const handleEventsPageChange = useCallback(
    (nextPage) => {
      if (activeSearchFiltersRef.current) {
        return searchEvents({
          ...activeSearchFiltersRef.current,
          page: nextPage,
          limit: USER_EVENTS_PAGE_SIZE,
        });
      }
      return fetchEvents(token, false, nextPage, USER_EVENTS_PAGE_SIZE);
    },
    [fetchEvents, searchEvents, token]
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
    const limit = includePast ? ADMIN_EVENTS_PAGE_SIZE : USER_EVENTS_PAGE_SIZE;
    const path = includePast
      ? `/api/events?includePast=true&page=1&limit=${limit}`
      : `/api/events?page=1&limit=${limit}`;

    apiRequest(path, { token })
      .then((data) => {
        if (!cancelled) {
          setEvents(data.events || []);
          setEventsPagination(normalizePagination(data, 1, limit));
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
    navigate(newUser?.role === "ADMIN" ? "/admin" : "/");
  };

  const handleLogout = () => {
    activeSearchFiltersRef.current = null;
    setToken("");
    setUser(null);
    setEvents([]);
    setEventsPagination({
      page: 1,
      limit: USER_EVENTS_PAGE_SIZE,
      totalItems: 0,
      totalPages: 1,
    });
    setBookings([]);
    localStorage.removeItem("tb_token");
    localStorage.removeItem("tb_user");
    routerNavigate("/auth");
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

  const isAdmin = user?.role === "ADMIN";
  const activeRoute = isAdmin
    ? currentPath === "/profile"
      ? "/profile"
      : "/admin"
    : currentPath === "/admin"
      ? "/"
      : currentPath;

  return (
    <div className="editorial-dot-bg min-h-screen w-full bg-[#F8F7F2] dark:bg-[#0F0E0D] bg-[var(--bg-page)] text-[#1E1E1E] dark:text-[#F4F1EA] text-[var(--text-primary)]">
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
          <Routes>
            <Route
              path="/auth"
              element={
                <AuthPage theme={theme} onAuthenticated={handleAuthenticated} />
              }
            />
            <Route path="*" element={<Navigate to="/auth" replace />} />
          </Routes>
        ) : (
          <div ref={routePanelRef}>
            <Routes>
              <Route
                path="/"
                element={
                  isAdmin ? (
                    <Navigate to="/admin" replace />
                  ) : (
                    <HomePage
                      events={events}
                      loading={eventsLoading}
                      token={token}
                      theme={theme}
                      isAdmin={isAdmin}
                      onNavigate={navigate}
                      onBookingSuccess={() => {
                        fetchEvents(token, false);
                        fetchBookings(token);
                      }}
                    />
                  )
                }
              />
              <Route
                path="/events"
                element={
                  isAdmin ? (
                    <Navigate to="/admin" replace />
                  ) : (
                    <EventsDashboard
                      events={events}
                      pagination={eventsPagination}
                      loading={eventsLoading}
                      token={token}
                      theme={theme}
                      isAdmin={isAdmin}
                      onNavigate={navigate}
                      onPageChange={handleEventsPageChange}
                      onSearch={searchEvents}
                      onResetSearch={() => {
                        activeSearchFiltersRef.current = null;
                        fetchEvents(token, false, 1, USER_EVENTS_PAGE_SIZE);
                      }}
                      onBookingSuccess={() => {
                        if (activeSearchFiltersRef.current) {
                          searchEvents(activeSearchFiltersRef.current);
                        } else {
                          fetchEvents(
                            token,
                            false,
                            eventsPagination.page,
                            USER_EVENTS_PAGE_SIZE
                          );
                        }
                        fetchBookings(token);
                      }}
                    />
                  )
                }
              />
              <Route
                path="/bookings"
                element={
                  isAdmin ? (
                    <Navigate to="/admin" replace />
                  ) : (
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
                  )
                }
              />
              <Route
                path="/profile"
                element={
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
                }
              />
              <Route
                path="/admin"
                element={
                  isAdmin ? (
                    <AdminPanel
                      events={events}
                      token={token}
                      theme={theme}
                      onRefresh={() => fetchEvents(token, true)}
                    />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />
              <Route
                path="/auth"
                element={<Navigate to={isAdmin ? "/admin" : "/"} replace />}
              />
              <Route
                path="*"
                element={<Navigate to={isAdmin ? "/admin" : "/"} replace />}
              />
            </Routes>
          </div>
        )}
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
