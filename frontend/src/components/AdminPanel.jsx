import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "../api/client.js";
import { useOneTimeListArrival } from "../hooks/useGsapAnimations.js";
import {
  formatCurrency,
  formatEventDate,
  isEventStarted,
} from "../utils/format.js";
import {
  validateEventForm,
  validatePositiveWholeNumber,
} from "../utils/validation.js";
import EventDetailsModal from "./EventDetailsModal.jsx";
import FormFieldError from "./FormFieldError.jsx";
import PaginationControls from "./PaginationControls.jsx";

const EVENT_CATEGORIES = ["Concert", "Conference", "Sports", "Theatre"];
const MANAGE_PAGE_SIZE = 6;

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
  const payload = {
    event_code: form.event_code,
    name: form.name,
    venue: form.venue,
    category: form.category,
    date_time: new Date(form.date_time).toISOString(),
    ticket_price: Number(form.ticket_price),
    seats_available: Number(form.seats_available),
    description: form.description ?? "",
    image_url: form.image_url.trim() ? form.image_url.trim() : null,
  };
  if (form.organizer.trim()) {
    payload.organizer = form.organizer.trim();
  }
  if (form.duration_minutes !== "" && Number(form.duration_minutes) > 0) {
    payload.duration_minutes = Number(form.duration_minutes);
  }
  return payload;
}

function toDatetimeLocalValue(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function errorInputState(errors, prefix, field) {
  const hasError = Boolean(errors[field]);
  return {
    ariaInvalid: hasError,
    ariaDescribedBy: hasError ? `${prefix}-${field}-error` : undefined,
    errorClass: hasError ? "!border-[#C82323] dark:!border-[#E03E3E]" : "",
    errorId: `${prefix}-${field}-error`,
    message: errors[field],
  };
}

export default function AdminPanel({
  events,
  token,
  theme = "light",
  onRefresh,
}) {
  const [eventForm, setEventForm] = useState(initialEventForm);
  const [createErrors, setCreateErrors] = useState({});
  const [createOpen, setCreateOpen] = useState(true);
  const [manageSearch, setManageSearch] = useState("");
  const [managePage, setManagePage] = useState(1);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(initialEventForm);
  const [editErrors, setEditErrors] = useState({});
  const [rowSeatCounts, setRowSeatCounts] = useState({});
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [previewEvent, setPreviewEvent] = useState(null);
  const manageListRef = useRef(null);

  const totalOpenSeats = events.reduce(
    (sum, ev) => sum + Math.max(0, Number(ev.seats_available) || 0),
    0
  );
  const soldOutCount = events.filter(
    (ev) => Number(ev.seats_available) <= 0
  ).length;

  const query = manageSearch.trim().toLowerCase();
  const filteredEvents = query
    ? events.filter((ev) =>
        [ev.name, ev.event_code, ev.venue, ev.category]
          .filter(Boolean)
          .some((field) => field.toLowerCase().includes(query))
      )
    : events;

  const totalPages = Math.max(
    1,
    Math.ceil(filteredEvents.length / MANAGE_PAGE_SIZE)
  );
  const safePage = Math.min(managePage, totalPages);
  const paginatedEvents = filteredEvents.slice(
    (safePage - 1) * MANAGE_PAGE_SIZE,
    safePage * MANAGE_PAGE_SIZE
  );
  const manageSignature = paginatedEvents
    .map((ev) => `${ev.id}:${ev.seats_available}`)
    .join(",");

  useOneTimeListArrival(
    manageListRef,
    ".admin-manage-row",
    `${manageSignature}|page:${safePage}|${theme}`
  );

  const updateCreateField = (field, value) => {
    setEventForm((f) => ({ ...f, [field]: value }));
    setCreateErrors((prev) => (prev[field] ? { ...prev, [field]: "" } : prev));
  };

  const updateEditField = (field, value) => {
    setEditForm((f) => ({ ...f, [field]: value }));
    setEditErrors((prev) => (prev[field] ? { ...prev, [field]: "" } : prev));
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    const validationErrors = validateEventForm(eventForm);
    if (Object.keys(validationErrors).length > 0) {
      setCreateErrors(validationErrors);
      return;
    }

    setCreateErrors({});
    try {
      await apiRequest("/api/events", {
        method: "POST",
        token,
        body: buildEventPayload(eventForm),
      });
      setEventForm(initialEventForm);
      toast.success("Event created successfully.");
      onRefresh();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const startEditing = (ev) => {
    setEditingId(ev.id);
    setEditErrors({});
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
  };

  const handleUpdateEvent = async (e) => {
    e.preventDefault();
    const validationErrors = validateEventForm(editForm);
    if (Object.keys(validationErrors).length > 0) {
      setEditErrors(validationErrors);
      return;
    }

    setEditErrors({});
    try {
      await apiRequest(`/api/events/${editingId}`, {
        method: "PUT",
        token,
        body: buildEventPayload(editForm),
      });
      setEditingId(null);
      toast.success("Event updated successfully.");
      onRefresh();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const addSeatsToEvent = async (targetId, seatDelta) => {
    if (!targetId) {
      return;
    }
    const seatError = validatePositiveWholeNumber(seatDelta, "Seats to add");
    if (seatError) {
      toast.error(seatError);
      return;
    }
    try {
      await apiRequest(`/api/events/${targetId}/add-seats`, {
        method: "POST",
        token,
        body: { seats: Number(seatDelta) },
      });
      toast.success("Seats added successfully.");
      onRefresh();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteEvent = async (id) => {
    try {
      await apiRequest(`/api/events/${id}`, { method: "DELETE", token });
      if (editingId === id) {
        setEditingId(null);
      }
      setConfirmDeleteId(null);
      toast.success("Event deleted.");
      onRefresh();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Admin Panel
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Create events, update details, and manage seat inventory
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-[var(--border-editorial)] bg-[var(--bg-surface)] px-3 py-1 font-mono text-xs font-semibold text-[var(--text-primary)]">
            {events.length} Total Events
          </span>
          <span className="inline-flex items-center rounded-full border border-[var(--border-success)] bg-[var(--bg-success-soft)] px-3 py-1 font-mono text-xs font-semibold text-[var(--status-green)]">
            {totalOpenSeats.toLocaleString("en-IN")} Open Seats
          </span>
          <span className="inline-flex items-center rounded-full border border-[var(--border-danger)] bg-[var(--bg-danger-soft)] px-3 py-1 font-mono text-xs font-semibold text-[#C82323] dark:text-[#E03E3E]">
            {soldOutCount} Sold Out
          </span>
        </div>
      </div>

      <div className="surface-card relative overflow-hidden bg-white dark:bg-[#181715] border border-[var(--border-editorial)] border-t-[3px] border-t-[#C82323] dark:border-t-[#E03E3E] p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-[var(--text-primary)]">
            Create New Event
          </h3>
          <button
            type="button"
            onClick={() => setCreateOpen((prev) => !prev)}
            className="rounded-lg border border-[var(--border-editorial)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[#C82323] dark:hover:border-[#E03E3E] hover:text-[#C82323] dark:hover:text-[#E03E3E] transition cursor-pointer"
          >
            {createOpen ? "Hide Form" : "Show Create Form"}
          </button>
        </div>

        {createOpen && (
          <form onSubmit={handleCreateEvent} noValidate className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(() => {
                const nameErr = errorInputState(createErrors, "create", "name");
                const codeErr = errorInputState(
                  createErrors,
                  "create",
                  "event_code"
                );
                const catErr = errorInputState(
                  createErrors,
                  "create",
                  "category"
                );
                const venueErr = errorInputState(
                  createErrors,
                  "create",
                  "venue"
                );
                const dateErr = errorInputState(
                  createErrors,
                  "create",
                  "date_time"
                );
                const priceErr = errorInputState(
                  createErrors,
                  "create",
                  "ticket_price"
                );
                const seatsErr = errorInputState(
                  createErrors,
                  "create",
                  "seats_available"
                );
                const imageErr = errorInputState(
                  createErrors,
                  "create",
                  "image_url"
                );
                const orgErr = errorInputState(
                  createErrors,
                  "create",
                  "organizer"
                );
                const durErr = errorInputState(
                  createErrors,
                  "create",
                  "duration_minutes"
                );

                return (
                  <>
                    <div>
                      <label
                        htmlFor="create-event-name"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                      >
                        Event Title
                      </label>
                      <input
                        id="create-event-name"
                        type="text"
                        required
                        aria-invalid={nameErr.ariaInvalid}
                        aria-describedby={nameErr.ariaDescribedBy}
                        placeholder="Event Name"
                        value={eventForm.name}
                        onChange={(e) =>
                          updateCreateField("name", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${nameErr.errorClass}`}
                      />
                      <FormFieldError
                        id={nameErr.errorId}
                        message={nameErr.message}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="create-event-code"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                      >
                        Event Code
                      </label>
                      <input
                        id="create-event-code"
                        type="text"
                        required
                        aria-invalid={codeErr.ariaInvalid}
                        aria-describedby={codeErr.ariaDescribedBy}
                        placeholder="Event Code (e.g. EVT-CONCERT-02)"
                        value={eventForm.event_code}
                        onChange={(e) =>
                          updateCreateField("event_code", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${codeErr.errorClass}`}
                      />
                      <FormFieldError
                        id={codeErr.errorId}
                        message={codeErr.message}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="create-event-category"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                      >
                        Category
                      </label>
                      <select
                        id="create-event-category"
                        required
                        aria-label="Category"
                        aria-invalid={catErr.ariaInvalid}
                        aria-describedby={catErr.ariaDescribedBy}
                        value={eventForm.category}
                        onChange={(e) =>
                          updateCreateField("category", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${catErr.errorClass}`}
                      >
                        <option value="">Select Category</option>
                        {EVENT_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <FormFieldError
                        id={catErr.errorId}
                        message={catErr.message}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="create-event-venue"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                      >
                        Venue
                      </label>
                      <input
                        id="create-event-venue"
                        type="text"
                        required
                        aria-invalid={venueErr.ariaInvalid}
                        aria-describedby={venueErr.ariaDescribedBy}
                        placeholder="Venue"
                        value={eventForm.venue}
                        onChange={(e) =>
                          updateCreateField("venue", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${venueErr.errorClass}`}
                      />
                      <FormFieldError
                        id={venueErr.errorId}
                        message={venueErr.message}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="create-event-datetime"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                      >
                        Date &amp; Time
                      </label>
                      <input
                        id="create-event-datetime"
                        type="datetime-local"
                        required
                        aria-invalid={dateErr.ariaInvalid}
                        aria-describedby={dateErr.ariaDescribedBy}
                        value={eventForm.date_time}
                        onChange={(e) =>
                          updateCreateField("date_time", e.target.value)
                        }
                        className={`theme-input dark:[color-scheme:dark] w-full rounded-xl px-3 py-2 text-sm ${dateErr.errorClass}`}
                      />
                      <FormFieldError
                        id={dateErr.errorId}
                        message={dateErr.message}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="create-event-price"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                      >
                        Ticket Price (₹)
                      </label>
                      <input
                        id="create-event-price"
                        type="number"
                        min={0}
                        step="0.01"
                        required
                        aria-invalid={priceErr.ariaInvalid}
                        aria-describedby={priceErr.ariaDescribedBy}
                        placeholder="Ticket Price (₹)"
                        value={eventForm.ticket_price}
                        onChange={(e) =>
                          updateCreateField("ticket_price", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${priceErr.errorClass}`}
                      />
                      <FormFieldError
                        id={priceErr.errorId}
                        message={priceErr.message}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="create-event-seats"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                      >
                        Total Seats
                      </label>
                      <input
                        id="create-event-seats"
                        type="number"
                        min={0}
                        required
                        aria-invalid={seatsErr.ariaInvalid}
                        aria-describedby={seatsErr.ariaDescribedBy}
                        placeholder="Initial Seats"
                        value={eventForm.seats_available}
                        onChange={(e) =>
                          updateCreateField("seats_available", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${seatsErr.errorClass}`}
                      />
                      <FormFieldError
                        id={seatsErr.errorId}
                        message={seatsErr.message}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="create-event-image"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                      >
                        Banner Image URL (Optional)
                      </label>
                      <input
                        id="create-event-image"
                        type="text"
                        aria-invalid={imageErr.ariaInvalid}
                        aria-describedby={imageErr.ariaDescribedBy}
                        placeholder="Banner Image URL (optional)"
                        value={eventForm.image_url}
                        onChange={(e) =>
                          updateCreateField("image_url", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${imageErr.errorClass}`}
                      />
                      <FormFieldError
                        id={imageErr.errorId}
                        message={imageErr.message}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="create-event-organizer"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                      >
                        Organizer (Optional)
                      </label>
                      <input
                        id="create-event-organizer"
                        type="text"
                        aria-invalid={orgErr.ariaInvalid}
                        aria-describedby={orgErr.ariaDescribedBy}
                        placeholder="Organizer (optional)"
                        value={eventForm.organizer}
                        onChange={(e) =>
                          updateCreateField("organizer", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${orgErr.errorClass}`}
                      />
                      <FormFieldError
                        id={orgErr.errorId}
                        message={orgErr.message}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="create-event-duration"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                      >
                        Duration (Minutes)
                      </label>
                      <input
                        id="create-event-duration"
                        type="number"
                        min={1}
                        aria-invalid={durErr.ariaInvalid}
                        aria-describedby={durErr.ariaDescribedBy}
                        placeholder="Duration (minutes)"
                        value={eventForm.duration_minutes}
                        onChange={(e) =>
                          updateCreateField("duration_minutes", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${durErr.errorClass}`}
                      />
                      <FormFieldError
                        id={durErr.errorId}
                        message={durErr.message}
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label
                        htmlFor="create-event-description"
                        className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                      >
                        Event Description
                      </label>
                      <textarea
                        id="create-event-description"
                        rows={2}
                        placeholder="Event Description (optional)"
                        value={eventForm.description}
                        onChange={(e) =>
                          updateCreateField("description", e.target.value)
                        }
                        className="theme-input w-full rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                  </>
                );
              })()}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-xl bg-[#C82323] dark:bg-[#E03E3E] px-5 py-2.5 text-sm font-bold text-white hover:opacity-95 transition cursor-pointer"
              >
                + Create Event
              </button>
            </div>
          </form>
        )}
      </div>

      {editingId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-event-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setEditingId(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop)] backdrop-blur-sm p-4"
        >
          <form
            onSubmit={handleUpdateEvent}
            noValidate
            className="surface-card w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#181715] border-[var(--border-accent-soft)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h3
                id="edit-event-title"
                className="text-lg font-bold text-[var(--text-primary)]"
              >
                Edit Event
              </h3>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="rounded-lg border border-[var(--border-subtle)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Cancel Edit
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(() => {
                const codeErr = errorInputState(
                  editErrors,
                  "edit",
                  "event_code"
                );
                const nameErr = errorInputState(editErrors, "edit", "name");
                const venueErr = errorInputState(editErrors, "edit", "venue");
                const catErr = errorInputState(editErrors, "edit", "category");
                const dateErr = errorInputState(
                  editErrors,
                  "edit",
                  "date_time"
                );
                const priceErr = errorInputState(
                  editErrors,
                  "edit",
                  "ticket_price"
                );
                const seatsErr = errorInputState(
                  editErrors,
                  "edit",
                  "seats_available"
                );
                const durErr = errorInputState(
                  editErrors,
                  "edit",
                  "duration_minutes"
                );
                const orgErr = errorInputState(
                  editErrors,
                  "edit",
                  "organizer"
                );
                const imageErr = errorInputState(
                  editErrors,
                  "edit",
                  "image_url"
                );

                return (
                  <>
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
                        aria-invalid={codeErr.ariaInvalid}
                        aria-describedby={codeErr.ariaDescribedBy}
                        value={editForm.event_code}
                        onChange={(e) =>
                          updateEditField("event_code", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${codeErr.errorClass}`}
                      />
                      <FormFieldError
                        id={codeErr.errorId}
                        message={codeErr.message}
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
                        aria-invalid={nameErr.ariaInvalid}
                        aria-describedby={nameErr.ariaDescribedBy}
                        value={editForm.name}
                        onChange={(e) =>
                          updateEditField("name", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${nameErr.errorClass}`}
                      />
                      <FormFieldError
                        id={nameErr.errorId}
                        message={nameErr.message}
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
                        aria-invalid={venueErr.ariaInvalid}
                        aria-describedby={venueErr.ariaDescribedBy}
                        value={editForm.venue}
                        onChange={(e) =>
                          updateEditField("venue", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${venueErr.errorClass}`}
                      />
                      <FormFieldError
                        id={venueErr.errorId}
                        message={venueErr.message}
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
                        aria-invalid={catErr.ariaInvalid}
                        aria-describedby={catErr.ariaDescribedBy}
                        value={editForm.category}
                        onChange={(e) =>
                          updateEditField("category", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${catErr.errorClass}`}
                      />
                      <FormFieldError
                        id={catErr.errorId}
                        message={catErr.message}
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
                        aria-invalid={dateErr.ariaInvalid}
                        aria-describedby={dateErr.ariaDescribedBy}
                        value={editForm.date_time}
                        onChange={(e) =>
                          updateEditField("date_time", e.target.value)
                        }
                        className={`theme-input dark:[color-scheme:dark] w-full rounded-xl px-3 py-2 text-sm ${dateErr.errorClass}`}
                      />
                      <FormFieldError
                        id={dateErr.errorId}
                        message={dateErr.message}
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
                        aria-invalid={priceErr.ariaInvalid}
                        aria-describedby={priceErr.ariaDescribedBy}
                        value={editForm.ticket_price}
                        onChange={(e) =>
                          updateEditField("ticket_price", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${priceErr.errorClass}`}
                      />
                      <FormFieldError
                        id={priceErr.errorId}
                        message={priceErr.message}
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
                        aria-invalid={seatsErr.ariaInvalid}
                        aria-describedby={seatsErr.ariaDescribedBy}
                        value={editForm.seats_available}
                        onChange={(e) =>
                          updateEditField("seats_available", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${seatsErr.errorClass}`}
                      />
                      <FormFieldError
                        id={seatsErr.errorId}
                        message={seatsErr.message}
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
                        aria-invalid={durErr.ariaInvalid}
                        aria-describedby={durErr.ariaDescribedBy}
                        value={editForm.duration_minutes}
                        onChange={(e) =>
                          updateEditField("duration_minutes", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${durErr.errorClass}`}
                      />
                      <FormFieldError
                        id={durErr.errorId}
                        message={durErr.message}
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
                        aria-invalid={orgErr.ariaInvalid}
                        aria-describedby={orgErr.ariaDescribedBy}
                        value={editForm.organizer}
                        onChange={(e) =>
                          updateEditField("organizer", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${orgErr.errorClass}`}
                      />
                      <FormFieldError
                        id={orgErr.errorId}
                        message={orgErr.message}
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
                        aria-invalid={imageErr.ariaInvalid}
                        aria-describedby={imageErr.ariaDescribedBy}
                        value={editForm.image_url}
                        onChange={(e) =>
                          updateEditField("image_url", e.target.value)
                        }
                        className={`theme-input w-full rounded-xl px-3 py-2 text-sm ${imageErr.errorClass}`}
                      />
                      <FormFieldError
                        id={imageErr.errorId}
                        message={imageErr.message}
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
                          updateEditField("description", e.target.value)
                        }
                        className="theme-input w-full rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                  </>
                );
              })()}
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-xl bg-[#C82323] dark:bg-[#E03E3E] px-5 py-2 text-sm font-semibold text-white hover:opacity-95 transition cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="surface-card bg-white dark:bg-[#181715] border border-[var(--border-editorial)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              Manage Events
            </h3>
            <span className="rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
              {filteredEvents.length}
            </span>
          </div>
          <input
            type="search"
            value={manageSearch}
            onChange={(e) => {
              setManageSearch(e.target.value);
              setManagePage(1);
            }}
            placeholder="Filter events by title, code, or venue..."
            className="theme-input w-full sm:w-72 rounded-xl px-3 py-2 text-xs sm:text-sm"
          />
        </div>

        {filteredEvents.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)] py-4">
            No matching events to manage.
          </p>
        ) : (
          <div
            className={
              totalPages > 1
                ? "admin-manage-list-wrap min-h-[430px] flex flex-col justify-between gap-4"
                : "admin-manage-list-wrap space-y-4"
            }
          >
            <div
              ref={manageListRef}
              className="divide-y divide-[var(--border-subtle)]"
            >
              {paginatedEvents.map((ev) => {
                const rowSeats = rowSeatCounts[ev.id] ?? 10;
                const isConfirmingDelete = confirmDeleteId === ev.id;
                const started = isEventStarted(ev.date_time);
                const soldOut = Number(ev.seats_available) <= 0;
                const availabilityText = started
                  ? "Event Started"
                  : soldOut
                    ? "Sold Out"
                    : ev.booked_seats !== undefined && ev.total_seats !== undefined
                      ? `${ev.booked_seats} / ${ev.total_seats} seats available`
                      : `${ev.seats_available} seats available`;
                const statusClass = started
                  ? "bg-[var(--bg-warning-soft)] text-[var(--text-warning)] border-[var(--border-warning)]"
                  : soldOut
                    ? "bg-[var(--bg-danger-soft)] text-[#C82323] dark:text-[#E03E3E] border-[var(--border-danger)]"
                    : "bg-[var(--bg-success-soft)] text-[#1B7A43] dark:text-[#22A05B] border-[var(--border-success)]";

                return (
                  <div key={ev.id} className="admin-manage-slot">
                    <div className="admin-manage-row flex flex-wrap items-center justify-between py-3.5 gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-[var(--text-primary)]">
                            {ev.name}
                          </p>
                          <span className="font-mono text-xs text-[var(--text-muted)]">
                            {ev.event_code}
                          </span>
                          <span className="rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                            {ev.category}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${statusClass}`}
                          >
                            {availabilityText}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {ev.venue} • {formatEventDate(ev.date_time)} •{" "}
                          {formatCurrency(ev.ticket_price)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewEvent(ev)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-input)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[#C82323] dark:hover:border-[#E03E3E] hover:text-[#C82323] dark:hover:text-[#E03E3E] transition cursor-pointer"
                        >
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                          View
                        </button>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={1}
                            aria-label={`Add seats for ${ev.name}`}
                            value={rowSeats}
                            onChange={(e) =>
                              setRowSeatCounts((prev) => ({
                                ...prev,
                                [ev.id]: Math.max(1, Number(e.target.value) || 1),
                              }))
                            }
                            className="theme-input w-16 rounded-lg px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => addSeatsToEvent(ev.id, rowSeats)}
                            className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[#C82323] dark:hover:border-[#E03E3E] hover:text-[#C82323] dark:hover:text-[#E03E3E] transition cursor-pointer"
                          >
                            + Add Seats
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => startEditing(ev)}
                          className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[#C82323] dark:hover:border-[#E03E3E] hover:text-[#C82323] dark:hover:text-[#E03E3E] transition cursor-pointer"
                        >
                          Edit
                        </button>
                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteEvent(ev.id)}
                              className="rounded-lg bg-[#C82323] dark:bg-[#E03E3E] px-2.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 transition cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-[var(--border-input)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
                            >
                              Keep Event
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(ev.id)}
                            className="rounded-lg border border-[var(--border-danger)] bg-[var(--bg-danger-soft)] px-3 py-1.5 text-xs font-semibold text-[#C82323] dark:text-[#E03E3E] hover:bg-[#C82323] dark:hover:bg-[#E03E3E] hover:text-white transition cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <PaginationControls
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filteredEvents.length}
              pageSize={MANAGE_PAGE_SIZE}
              onPageChange={setManagePage}
            />
          </div>
        )}
      </div>

      {previewEvent && (
        <EventDetailsModal
          key={previewEvent.id}
          event={previewEvent}
          token={token}
          isAdmin
          onEdit={(ev) => {
            setPreviewEvent(null);
            startEditing(ev);
          }}
          onClose={() => setPreviewEvent(null)}
        />
      )}
    </section>
  );
}
