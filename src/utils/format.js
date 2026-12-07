export function formatMxn(value) {
  return `$${Number(value).toFixed(2)}`;
}

export function formatTime(date = new Date()) {
  return date.toLocaleTimeString();
}

export function stringifyDetail(detail) {
  return typeof detail === "string" ? detail : JSON.stringify(detail, null, 2);
}
