import { useRef, useState } from "react";
import { apiRequest } from "../api/client.js";
import { usePanelEntrance, useScrollReveal } from "../hooks/useGsapAnimations.js";
import { formatCurrency, formatEventDate } from "../utils/format.js";

const initialEventForm = {
  event_code: "",
  name: "",
  venue: "",
  category: "",
  date_time: "",
  ticket_price: "",
  seats_available: "",
  description: "",
  image_url: "",
  organizer: "",
  duration_minutes: "",
};

function buildEventPayload(form) {
  return {
    event_code: form.event_code,
    name: form.name,
    venue: form.venue,
    category: form.category,
    date_time: new Date(form.date_time).toISOString(),
    ticket_price: Number(form.ticket_price),
    seats_available: Number(form.seats_available),
    description: form.description ?? "",
    image_url: form.image_url?.trim() ? form.image_url.trim() : null,
    organizer: form.organizer?.trim() || undefined,
    duration_minutes:
      form.duration_minutes === "" || form.duration_minutes === null
        ? undefined
        : Number(form.duration_minutes),
  };
}

function toDatetimeLocalValue(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function AdminPanel({
  events,
  token,
  theme = "light",
  onRefresh,
}) {
  const [eventForm, setEventForm] = useState(initialEventForm);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(initialEventForm);
  const [seatEventId, setSeatEventId] = useState("");
  const [seatsToAdd, setSeatsToAdd] = useState(10);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const editPanelRef = useRef(null);
  const adminRootRef = useRef(null);

  usePanelEntrance(editPanelRef, editingId ? `${editingId}:${theme}` : null);
  useScrollReveal(
    adminRootRef,
    ".admin-scroll-card",
    null,
    `${events.length}|${theme}`
  );

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setFeedback("");
    setError("");
    try {
      await apiRequest("/api/events", {
        method: "POST",
        token,
        body: buildEventPayload(eventForm),
      });
      setEventForm(initialEventForm);
      setFeedback("Event created successfully.");
      onRefresh();
    } catch (err) {
      setError(err.message);
    }
  };

  const startEditing = (ev) => {
    setEditingId(ev.id);
    setEditForm({
      event_code: ev.event_code,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      date_time: toDatetimeLocalValue(ev.date_time),
      ticket_price: String(ev.ticket_price),
      seats_available: String(ev.seats_available),
      description: ev.description || "",
      image_url: ev.image_url || "",
      organizer: ev.organizer || "",
      duration_minutes:
        ev.duration_minutes !== undefined && ev.duration_minutes !== null
          ? String(ev.duration_minutes)
          : "",
    });
    setFeedback("");
    setError("");
  };

  const handleUpdateEvent = async (e) => {
    e.preventDefault();
    setFeedback("");
    setError("");
    try {
      await apiRequest(`/api/events/${editingId}`, {
        method: "PUT",
        token,
        body: buildEventPayload(editForm),
      });
      setEditingId(null);
      setFeedback("Event updated successfully.");
      onRefresh();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddSeats = async (e) => {
    e.preventDefault();
    const targetId = seatEventId || events[0]?.id;
    if (!targetId) {
      return;
    }
    setFeedback("");
    setError("");
    try {
      await apiRequest(`/api/events/${targetId}/add-seats`, {
        method: "POST",
        token,
        body: { seats: Number(seatsToAdd) },
      });
      setFeedback("Seats added successfully.");
      onRefresh();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteEvent = async (id) => {
    setFeedback("");
    setError("");
    try {
      await apiRequest(`/api/events/${id}`, { method: "DELETE", token });
      if (editingId === id) {
        setEditingId(null);
      }
      setFeedback("Event deleted.");
      onRefresh();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section ref={adminRootRef} className="space-y-6">
      <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
        Admin Panel
      </h2>

      {feedback && (
        <div className="rounded-xl border border-[var(--border-success)] bg-[var(--bg-success-soft)] px-4 py-3 text-sm font-medium text-[var(--text-success)]">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-[var(--border-danger)] bg-[var(--bg-danger-soft)] px-4 py-3 text-sm font-medium text-[var(--text-danger)]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleCreateEvent}
          className="admin-scroll-card surface-card p-5 space-y-4"
        >
          <h3 className="text-lg font-bold text-[var(--text-primary)]">Create New Event</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Event Code (e.g. EVT-201)"
              value={eventForm.event_code}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, event_code: e.target.value }))
              }
              className="theme-input rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Event Name"
              value={eventForm.name}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, name: e.target.value }))
              }
              className="theme-input rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Venue"
              value={eventForm.venue}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, venue: e.target.value }))
              }
              className="theme-input rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Category"
              value={eventForm.category}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, category: e.target.value }))
              }
              className="theme-input rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="datetime-local"
              required
              value={eventForm.date_time}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, date_time: e.target.value }))
              }
              className="theme-input rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={0}
              step="0.01"
              required
              placeholder="Ticket Price (₹)"
              value={eventForm.ticket_price}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, ticket_price: e.target.value }))
              }
              className="theme-input rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={0}
              required
              placeholder="Initial Seats"
              value={eventForm.seats_available}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, seats_available: e.target.value }))
              }
              className="theme-input rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={1}
              placeholder="Duration (minutes)"
              value={eventForm.duration_minutes}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, duration_minutes: e.target.value }))
              }
              className="theme-input rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Organizer (optional)"
              value={eventForm.organizer}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, organizer: e.target.value }))
              }
              className="theme-input rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Banner Image URL (optional)"
              value={eventForm.image_url}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, image_url: e.target.value }))
              }
              className="theme-input rounded-xl px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Event Description (optional)"
              value={eventForm.description}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, description: e.target.value }))
              }
              className="theme-input rounded-xl px-3 py-2 text-sm sm:col-span-2"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] transition cursor-pointer"
          >
            Create Event
          </button>
        </form>

        <form
          onSubmit={handleAddSeats}
          className="admin-scroll-card surface-card p-5 space-y-4"
        >
          <h3 className="text-lg font-bold text-[var(--text-primary)]">
            Add Seats to Event
          </h3>
          <select
            value={seatEventId || events[0]?.id || ""}
            onChange={(e) => setSeatEventId(e.target.value)}
            className="theme-input w-full rounded-xl px-3 py-2 text-sm"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.event_code} — {ev.name} ({ev.seats_available} left)
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            required
            value={seatsToAdd}
            onChange={(e) => setSeatsToAdd(e.target.value)}
            className="theme-input w-full rounded-xl px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={events.length === 0}
            className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--btn-secondary-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--btn-secondary-text)] hover:bg-[var(--accent)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] disabled:opacity-50 transition cursor-pointer"
          >
            Add Seats
          </button>
        </form>
      </div>

      {editingId && (
        <form
          ref={editPanelRef}
          onSubmit={handleUpdateEvent}
          className="surface-card border-[var(--border-accent-soft)] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-[var(--text-primary)]">Edit Event</h3>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Cancel Edit
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="edit-event-code"
                className="block text-xs text-[var(--text-secondary)] mb-1"
              >
                Edit Event Code
              </label>
              <input
                id="edit-event-code"
                type="text"
                required
                value={editForm.event_code}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, event_code: e.target.value }))
                }
                className="theme-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="edit-event-name"
                className="block text-xs text-[var(--text-secondary)] mb-1"
              >
                Edit Event Name
              </label>
              <input
                id="edit-event-name"
                type="text"
                required
                value={editForm.name}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, name: e.target.value }))
                }
                className="theme-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="edit-event-venue"
                className="block text-xs text-[var(--text-secondary)] mb-1"
              >
                Edit Venue
              </label>
              <input
                id="edit-event-venue"
                type="text"
                required
                value={editForm.venue}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, venue: e.target.value }))
                }
                className="theme-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="edit-event-category"
                className="block text-xs text-[var(--text-secondary)] mb-1"
              >
                Edit Category
              </label>
              <input
                id="edit-event-category"
                type="text"
                required
                value={editForm.category}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, category: e.target.value }))
                }
                className="theme-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="edit-event-datetime"
                className="block text-xs text-[var(--text-secondary)] mb-1"
              >
                Edit Date &amp; Time
              </label>
              <input
                id="edit-event-datetime"
                type="datetime-local"
                required
                value={editForm.date_time}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, date_time: e.target.value }))
                }
                className="theme-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="edit-event-price"
                className="block text-xs text-[var(--text-secondary)] mb-1"
              >
                Edit Ticket Price (₹)
              </label>
              <input
                id="edit-event-price"
                type="number"
                min={0}
                step="0.01"
                required
                value={editForm.ticket_price}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, ticket_price: e.target.value }))
                }
                className="theme-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="edit-event-seats"
                className="block text-xs text-[var(--text-secondary)] mb-1"
              >
                Edit Seats Available
              </label>
              <input
                id="edit-event-seats"
                type="number"
                min={0}
                required
                value={editForm.seats_available}
                onChange={(e) =>
                  setEditForm((f) => ({
                    ...f,
                    seats_available: e.target.value,
                  }))
                }
                className="theme-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="edit-event-duration"
                className="block text-xs text-[var(--text-secondary)] mb-1"
              >
                Edit Duration (minutes)
              </label>
              <input
                id="edit-event-duration"
                type="number"
                min={1}
                value={editForm.duration_minutes}
                onChange={(e) =>
                  setEditForm((f) => ({
                    ...f,
                    duration_minutes: e.target.value,
                  }))
                }
                className="theme-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="edit-event-organizer"
                className="block text-xs text-[var(--text-secondary)] mb-1"
              >
                Edit Organizer
              </label>
              <input
                id="edit-event-organizer"
                type="text"
                value={editForm.organizer}
                onChange={(e) =>
                  setEditForm((f) => ({
                    ...f,
                    organizer: e.target.value,
                  }))
                }
                className="theme-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label
                htmlFor="edit-event-image"
                className="block text-xs text-[var(--text-secondary)] mb-1"
              >
                Edit Banner Image URL
              </label>
              <input
                id="edit-event-image"
                type="text"
                value={editForm.image_url}
                onChange={(e) =>
                  setEditForm((f) => ({
                    ...f,
                    image_url: e.target.value,
                  }))
                }
                className="theme-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label
                htmlFor="edit-event-description"
                className="block text-xs text-[var(--text-secondary)] mb-1"
              >
                Edit Description
              </label>
              <textarea
                id="edit-event-description"
                rows={2}
                value={editForm.description}
                onChange={(e) =>
                  setEditForm((f) => ({
                    ...f,
                    description: e.target.value,
                  }))
                }
                className="theme-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] transition cursor-pointer"
          >
            Save Changes
          </button>
        </form>
      )}

      <div className="admin-scroll-card surface-card p-5 space-y-3">
        <h3 className="text-lg font-bold text-[var(--text-primary)]">Manage Events</h3>
        {events.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">No events to manage.</p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between py-3 gap-4"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {ev.name} ({ev.event_code})
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {ev.venue} • {formatEventDate(ev.date_time)} •{" "}
                    {formatCurrency(ev.ticket_price)} • {ev.seats_available}{" "}
                    seats
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEditing(ev)}
                    className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(ev.id)}
                    className="rounded-lg border border-[var(--border-danger)] bg-[var(--bg-danger-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-text)] transition cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
