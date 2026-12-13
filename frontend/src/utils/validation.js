const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value) {
  return EMAIL_RE.test(String(value ?? "").trim());
}

/**
 * Validates Sign In and Create Account form fields.
 */
export function validateAuthForm({ mode, name, email, password }) {
  const errors = {};
  const trimmedEmail = String(email ?? "").trim();

  if (mode === "register" && !String(name ?? "").trim()) {
    errors.name = "Full name is required.";
  }

  if (!trimmedEmail) {
    errors.email = "Email is required.";
  } else if (!isValidEmail(trimmedEmail)) {
    errors.email = "Enter a valid email address.";
  }

  const pwd = String(password ?? "");
  if (mode === "register") {
    if (pwd.length < 6) {
      errors.password = "Password must be at least 6 characters.";
    }
  } else if (!pwd) {
    errors.password = "Password is required.";
  }

  return errors;
}

/**
 * Validates advanced event search filter fields (date window & price bounds).
 */
export function validateFilterForm({ fromDate, toDate, minPrice, maxPrice }) {
  const errors = {};
  const hasMin = String(minPrice ?? "").trim() !== "";
  const hasMax = String(maxPrice ?? "").trim() !== "";
  const minVal = hasMin ? Number(minPrice) : null;
  const maxVal = hasMax ? Number(maxPrice) : null;

  if (hasMin && (!Number.isFinite(minVal) || minVal < 0)) {
    errors.minPrice = "Min price must be 0 or greater.";
  }
  if (hasMax && (!Number.isFinite(maxVal) || maxVal < 0)) {
    errors.maxPrice = "Max price must be 0 or greater.";
  }
  if (!errors.minPrice && !errors.maxPrice && hasMin && hasMax && minVal > maxVal) {
    errors.maxPrice = "Max price must be at least Min price.";
  }

  if (fromDate && toDate) {
    const fromMs = new Date(fromDate).getTime();
    const toMs = new Date(toDate).getTime();
    if (!Number.isNaN(fromMs) && !Number.isNaN(toMs) && fromMs > toMs) {
      errors.toDate = "To date must be after From date.";
    }
  }

  return errors;
}

/**
 * Validates Admin Create Event and Edit Event form payloads.
 */
export function validateEventForm(form) {
  const errors = {};

  if (!String(form.name ?? "").trim()) {
    errors.name = "Event title is required.";
  }
  if (!String(form.event_code ?? "").trim()) {
    errors.event_code = "Event code is required.";
  }
  if (!String(form.category ?? "").trim()) {
    errors.category = "Category is required.";
  }
  if (!String(form.venue ?? "").trim()) {
    errors.venue = "Venue is required.";
  }

  const rawDate = String(form.date_time ?? "").trim();
  if (!rawDate || Number.isNaN(new Date(rawDate).getTime())) {
    errors.date_time = "Valid date & time is required.";
  }

  const rawPrice = String(form.ticket_price ?? "").trim();
  const priceVal = Number(rawPrice);
  if (rawPrice === "" || !Number.isFinite(priceVal) || priceVal < 0) {
    errors.ticket_price = "Ticket price must be 0 or greater.";
  }

  const rawSeats = String(form.seats_available ?? "").trim();
  const seatsVal = Number(rawSeats);
  if (rawSeats === "" || !Number.isInteger(seatsVal) || seatsVal < 0) {
    errors.seats_available = "Seats available must be a whole number (0 or more).";
  }

  const imageUrl = String(form.image_url ?? "").trim();
  if (imageUrl && !imageUrl.startsWith("/") && !/^https?:\/\//i.test(imageUrl)) {
    errors.image_url = "Image URL must be an http(s) URL or start with /.";
  }

  const organizer = String(form.organizer ?? "").trim();
  if (organizer.length > 120) {
    errors.organizer = "Organizer name cannot exceed 120 characters.";
  }

  const rawDuration = String(form.duration_minutes ?? "").trim();
  if (rawDuration !== "") {
    const durationVal = Number(rawDuration);
    if (!Number.isInteger(durationVal) || durationVal < 1) {
      errors.duration_minutes = "Duration must be a whole number of at least 1 minute.";
    }
  }

  return errors;
}

/**
 * Validates positive whole-number quantities (tickets or seats to add).
 */
export function validatePositiveWholeNumber(value, label, maxAvailable) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1) {
    return `${label} must be a whole number of at least 1.`;
  }
  if (maxAvailable !== undefined && num > maxAvailable) {
    return `Only ${maxAvailable} seat(s) available.`;
  }
  return "";
}
