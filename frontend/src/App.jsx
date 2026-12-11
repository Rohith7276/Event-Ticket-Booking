import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "./api/client.js";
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
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const fetchEvents = useCallback(async () => {
    setEventsLoading(true);
    setApiError("");
    try {
      const data = await apiRequest("/api/events");
      setEvents(data.events || []);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setEventsLoading(false);
    }
  }, []);

  const searchEvents = useCallback(async ({ q, category, venue }) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (venue) params.set("venue", venue);

    const qs = params.toString();
    if (!qs) {
      return fetchEvents();
    }

    setEventsLoading(true);
    setApiError("");
    try {
      const data = await apiRequest(`/api/events/search?${qs}`);
      setEvents(data.events || []);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setEventsLoading(false);
    }
  }, [fetchEvents]);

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
    let cancelled = false;
    apiRequest("/api/events")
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
  }, []);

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
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem("tb_token", newToken);
    localStorage.setItem("tb_user", JSON.stringify(newUser));
  };

  const handleLogout = () => {
    setToken("");
    setUser(null);
    setBookings([]);
    setActiveTab("events");
    localStorage.removeItem("tb_token");
    localStorage.removeItem("tb_user");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
              TB
            </span>
            <div>
              <h1 className="text-lg font-bold text-white">
                Event Ticket Booking
              </h1>
              <p className="text-xs text-slate-400">
                Browse events & book seats in real time
              </p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("events")}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition cursor-pointer ${
                activeTab === "events"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              Events
            </button>

            {user && (
              <button
                type="button"
                onClick={() => {
                  setBookingsLoading(true);
                  setActiveTab("bookings");
                }}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition cursor-pointer ${
                  activeTab === "bookings"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                My Bookings
              </button>
            )}

            {user?.role === "ADMIN" && (
              <button
                type="button"
                onClick={() => setActiveTab("admin")}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition cursor-pointer ${
                  activeTab === "admin"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                Admin Panel
              </button>
            )}

            {user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
                <span className="text-xs text-slate-300">
                  {user.name}{" "}
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase text-indigo-300">
                    {user.role}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Logout
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-indigo-500 transition cursor-pointer"
              >
                Sign In
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        {apiError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {apiError}
          </div>
        )}

        {activeTab === "events" && (
          <EventsDashboard
            events={events}
            loading={eventsLoading}
            user={user}
            token={token}
            onSearch={searchEvents}
            onResetSearch={fetchEvents}
            onBookingSuccess={() => {
              fetchEvents();
              if (token) fetchBookings(token);
            }}
            onRequireAuth={() => setShowAuthModal(true)}
          />
        )}

        {activeTab === "bookings" && user && (
          <MyBookings
            bookings={bookings}
            loading={bookingsLoading}
            token={token}
            onUpdated={() => {
              fetchBookings(token);
              fetchEvents();
            }}
          />
        )}

        {activeTab === "admin" && user?.role === "ADMIN" && (
          <AdminPanel
            events={events}
            token={token}
            onRefresh={fetchEvents}
          />
        )}
      </main>

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onAuthenticated={handleAuthenticated}
        />
      )}
    </div>
  );
}

export default App;
