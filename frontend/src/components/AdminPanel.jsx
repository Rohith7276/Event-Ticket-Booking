import { useState } from "react";
import { apiRequest } from "../api/client.js";

const initialEventForm = {
  event_code: "",
  name: "",
  venue: "",
  category: "",
  date_time: "",
  ticket_price: "",
  seats_available: "",
};

export default function AdminPanel({ events, token, onRefresh }) {
  const [eventForm, setEventForm] = useState(initialEventForm);
  const [seatEventId, setSeatEventId] = useState("");
  const [seatsToAdd, setSeatsToAdd] = useState(10);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setFeedback("");
    setError("");
    try {
      await apiRequest("/api/events", {
        method: "POST",
        token,
        body: {
          ...eventForm,
          date_time: new Date(eventForm.date_time).toISOString(),
          ticket_price: Number(eventForm.ticket_price),
          seats_available: Number(eventForm.seats_available),
        },
      });
      setEventForm(initialEventForm);
      setFeedback("Event created successfully.");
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
      await apiRequest("/api/add-seats", {
        method: "POST",
        token,
        body: { event_id: targetId, seats: Number(seatsToAdd) },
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
      setFeedback("Event deleted.");
      onRefresh();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="space-y-6">
      {feedback && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleCreateEvent}
          className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4"
        >
          <h3 className="text-lg font-bold text-white">Create New Event</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Event Code (e.g. EVT-201)"
              value={eventForm.event_code}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, event_code: e.target.value }))
              }
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              required
              placeholder="Event Name"
              value={eventForm.name}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, name: e.target.value }))
              }
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              required
              placeholder="Venue"
              value={eventForm.venue}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, venue: e.target.value }))
              }
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              required
              placeholder="Category"
              value={eventForm.category}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, category: e.target.value }))
              }
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              type="datetime-local"
              required
              value={eventForm.date_time}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, date_time: e.target.value }))
              }
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              type="number"
              min={0}
              step="0.01"
              required
              placeholder="Ticket Price"
              value={eventForm.ticket_price}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, ticket_price: e.target.value }))
              }
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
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
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white sm:col-span-2"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition cursor-pointer"
          >
            Create Event
          </button>
        </form>

        <form
          onSubmit={handleAddSeats}
          className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4"
        >
          <h3 className="text-lg font-bold text-white">Add Seats to Event</h3>
          <select
            value={seatEventId || events[0]?.id || ""}
            onChange={(e) => setSeatEventId(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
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
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            disabled={events.length === 0}
            className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition cursor-pointer"
          >
            Add Seats
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
        <h3 className="text-lg font-bold text-white">Manage Events</h3>
        {events.length === 0 ? (
          <p className="text-sm text-slate-400">No events to manage.</p>
        ) : (
          <div className="divide-y divide-slate-800">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between py-3 gap-4"
              >
                <div>
                  <p className="text-sm font-semibold text-white">
                    {ev.name} ({ev.event_code})
                  </p>
                  <p className="text-xs text-slate-400">
                    {ev.venue} • ${Number(ev.ticket_price).toFixed(2)} •{" "}
                    {ev.seats_available} seats
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteEvent(ev.id)}
                  className="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/15 transition cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
