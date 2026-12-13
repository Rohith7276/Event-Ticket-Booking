const CATEGORY_BANNERS = {
  concert: "/banners/concert.svg",
  music: "/banners/concert.svg",
  conference: "/banners/conference.svg",
  sports: "/banners/sports.svg",
  theatre: "/banners/theatre.svg",
  theater: "/banners/theatre.svg",
};

export function getCategoryBannerUrl(category, imageUrl) {
  const custom = typeof imageUrl === "string" ? imageUrl.trim() : "";
  if (custom) {
    return custom;
  }
  const key = typeof category === "string" ? category.trim().toLowerCase() : "";
  return CATEGORY_BANNERS[key] || "/banners/default.svg";
}

export function formatDuration(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  if (!total) return "—";
  const hrs = Math.floor(total / 60);
  const mins = total % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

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
