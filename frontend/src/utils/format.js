export function formatCurrency(amount) {
  return `₹${Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatEventDate(dateTime) {
  const date = new Date(dateTime);
  const datePart = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
  return `${datePart} • ${timePart}`;
}

export function isEventStarted(dateTime) {
  return new Date(dateTime) <= new Date();
}

export function getBookableMinPrice(events = []) {
  if (events.length === 0) return null;
  const bookable = events.filter(
    (e) => !isEventStarted(e.date_time) && Number(e.seats_available) > 0
  );
  const pool = bookable.length > 0 ? bookable : events;
  return Math.min(...pool.map((e) => Number(e.ticket_price) || 0));
}
