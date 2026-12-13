import { useRef, useState } from "react";
import { apiRequest } from "../api/client.js";
import { usePanelEntrance } from "../hooks/useGsapAnimations.js";
import { formatCurrency, formatEventDate } from "../utils/format.js";

const initialEventForm = {
  event_code: "",
  name: "",
  venue: "",
  category: "",
  date_time: "",
  ticket_price: "",
  seats_available: "",
};

function toDatetimeLocalValue(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function AdminPanel({ events, token, onRefresh }) {
  const [eventForm, setEventForm] = useState(initialEventForm);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(initialEventForm);
  const [seatEventId, setSeatEventId] = useState("");
  const [seatsToAdd, setSeatsToAdd] = useState(10);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const editPanelRef = useRef(null);

  usePanelEntrance(editPanelRef, editingId);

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
        body: {
          event_code: editForm.event_code,
          name: editForm.name,
          venue: editForm.venue,
          category: editForm.category,
          date_time: new Date(editForm.date_time).toISOString(),
          ticket_price: Number(editForm.ticket_price),
          seats_available: Number(editForm.seats_available),
        },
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
    <section className="space-y-6">
      {feedback && (
        <div className="rounded-xl border border-[#1F7A4C]/30 bg-[#1F7A4C]/10 px-4 py-3 text-sm font-medium text-[#1F7A4C]">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-[#BB3333]/30 bg-[#BB3333]/10 px-4 py-3 text-sm font-medium text-[#9E2828]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleCreateEvent}
          className="rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm space-y-4"
        >
          <h3 className="text-lg font-bold text-[#1F1A17]">Create New Event</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Event Code (e.g. EVT-201)"
              value={eventForm.event_code}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, event_code: e.target.value }))
              }
              className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              required
              placeholder="Event Name"
              value={eventForm.name}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, name: e.target.value }))
              }
              className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              required
              placeholder="Venue"
              value={eventForm.venue}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, venue: e.target.value }))
              }
              className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              required
              placeholder="Category"
              value={eventForm.category}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, category: e.target.value }))
              }
              className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
            />
            <input
              type="datetime-local"
              required
              value={eventForm.date_time}
              onChange={(e) =>
                setEventForm((f) => ({ ...f, date_time: e.target.value }))
              }
              className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] focus:border-[#BB3333] focus:bg-white focus:outline-none"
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
              className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none"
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
              className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] placeholder:text-[#8E847B] focus:border-[#BB3333] focus:bg-white focus:outline-none sm:col-span-2"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-[#BB3333] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9E2828] transition cursor-pointer"
          >
            Create Event
          </button>
        </form>

        <form
          onSubmit={handleAddSeats}
          className="rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm space-y-4"
        >
          <h3 className="text-lg font-bold text-[#1F1A17]">Add Seats to Event</h3>
          <select
            value={seatEventId || events[0]?.id || ""}
            onChange={(e) => setSeatEventId(e.target.value)}
            className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] focus:border-[#BB3333] focus:bg-white focus:outline-none"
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
            className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] focus:border-[#BB3333] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={events.length === 0}
            className="w-full rounded-lg bg-[#1F1A17] px-4 py-2 text-sm font-semibold text-[#F8F7F2] hover:bg-[#BB3333] disabled:opacity-50 transition cursor-pointer"
          >
            Add Seats
          </button>
        </form>
      </div>

      {editingId && (
        <form
          ref={editPanelRef}
          onSubmit={handleUpdateEvent}
          className="rounded-2xl border border-[#BB3333]/40 bg-white p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-[#1F1A17]">Edit Event</h3>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="text-xs text-[#6E655E] hover:text-[#1F1A17] cursor-pointer"
            >
              Cancel Edit
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="edit-event-code"
                className="block text-xs text-[#524A44] mb-1"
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
                className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] focus:border-[#BB3333] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="edit-event-name"
                className="block text-xs text-[#524A44] mb-1"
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
                className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] focus:border-[#BB3333] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="edit-event-venue"
                className="block text-xs text-[#524A44] mb-1"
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
                className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] focus:border-[#BB3333] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="edit-event-category"
                className="block text-xs text-[#524A44] mb-1"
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
                className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] focus:border-[#BB3333] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="edit-event-datetime"
                className="block text-xs text-[#524A44] mb-1"
              >
                Edit Date & Time
              </label>
              <input
                id="edit-event-datetime"
                type="datetime-local"
                required
                value={editForm.date_time}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, date_time: e.target.value }))
                }
                className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] focus:border-[#BB3333] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="edit-event-price"
                className="block text-xs text-[#524A44] mb-1"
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
                className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] focus:border-[#BB3333] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="edit-event-seats"
                className="block text-xs text-[#524A44] mb-1"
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
                className="w-full rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-2 text-sm text-[#1F1A17] focus:border-[#BB3333] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#BB3333] px-5 py-2 text-sm font-semibold text-white hover:bg-[#9E2828] transition cursor-pointer"
          >
            Save Changes
          </button>
        </form>
      )}

      <div className="rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-sm space-y-3">
        <h3 className="text-lg font-bold text-[#1F1A17]">Manage Events</h3>
        {events.length === 0 ? (
          <p className="text-sm text-[#6E655E]">No events to manage.</p>
        ) : (
          <div className="divide-y divide-[#EFECE3]">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between py-3 gap-4"
              >
                <div>
                  <p className="text-sm font-semibold text-[#1F1A17]">
                    {ev.name} ({ev.event_code})
                  </p>
                  <p className="text-xs text-[#6E655E]">
                    {ev.venue} • {formatEventDate(ev.date_time)} •{" "}
                    {formatCurrency(ev.ticket_price)} • {ev.seats_available}{" "}
                    seats
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEditing(ev)}
                    className="rounded-lg border border-[#D8D0C2] bg-[#F8F7F2] px-3 py-1.5 text-xs font-medium text-[#1F1A17] hover:border-[#BB3333] hover:text-[#BB3333] transition cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(ev.id)}
                    className="rounded-lg border border-[#BB3333]/35 bg-[#BB3333]/10 px-3 py-1.5 text-xs font-medium text-[#BB3333] hover:bg-[#BB3333] hover:text-white transition cursor-pointer"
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
