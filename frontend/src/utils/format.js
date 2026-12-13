export function formatCurrency(amount) {
  return `$${Number(amount).toFixed(2)}`;
}

export function formatEventDate(dateTime) {
  return new Date(dateTime).toLocaleString();
}

export function isEventStarted(dateTime) {
  return new Date(dateTime) <= new Date();
}
