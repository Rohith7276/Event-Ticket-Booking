export function formatCurrency(amount) {
  return `₹${Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatEventDate(dateTime) {
  return new Date(dateTime).toLocaleString();
}

export function isEventStarted(dateTime) {
  return new Date(dateTime) <= new Date();
}
