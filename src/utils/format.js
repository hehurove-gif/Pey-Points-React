import { SAVINGS_RATE } from "../config/constants.js";

const moneyFmt = new Intl.NumberFormat("es-MX", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const pluralEs = new Intl.PluralRules("es-MX");

export function formatMXN(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "$0.00 MXN";
  return `$${moneyFmt.format(n)} MXN`;
}

export function formatMXNShort(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "$0.00";
  return `$${moneyFmt.format(n)}`;
}

// Ahorro estimado de comisión (el backend manda el real en cada pago confirmado).
export function calcSavings(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n * SAVINGS_RATE * 100) / 100;
}

// "1234.5" -> "1,234.5" (solo presentación; el input conserva el valor sin comas).
export function groupThousands(str) {
  const [int, dec] = String(str ?? "").split(".");
  const grouped = (int || "").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return dec === undefined ? grouped : `${grouped}.${dec}`;
}

export function formatPhone(digits) {
  const d = String(digits ?? "").replace(/\D/g, "").slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)} ${d.slice(3)}`;
  return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
}

export function initials(name, phone) {
  const n = String(name ?? "").trim();
  if (!n) return phone ? String(phone).slice(-2) : "CL";
  const parts = n.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function pluralWord(count, one, other) {
  return pluralEs.select(count) === "one" ? `${count} ${one}` : `${count} ${other}`;
}

export function pluralKey(count) {
  return pluralEs.select(count);
}

export function formatTime(isoOrDate) {
  if (!isoOrDate) return "";
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  return d.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function formatCountdown(secs) {
  const s = Math.max(0, Math.floor(secs));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

// Puntos y otros conteos: 12500.5 -> "12,500.5"
export function formatNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString("es-MX", { maximumFractionDigits: 2 }) : "0";
}
