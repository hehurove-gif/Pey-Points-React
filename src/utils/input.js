// Sanitizado y validación de campos. Corrige del documento de pruebas:
// "+" aceptado en montos y reglas, teléfono con no-dígitos, monto sin límite de dígitos/ceros.
import {
  AMOUNT_DECIMALS,
  AMOUNT_INT_DIGITS,
  COUPON_MAX_LEN,
  MAX_AMOUNT_MXN,
  MAX_CONCEPT_LEN,
  MAX_NAME_LEN,
  MAX_PREMIO_LEN,
  MIN_AMOUNT_MXN,
  PHONE_DIGITS,
} from "../config/constants.js";
import { formatMXN } from "./format.js";

// Solo dígitos y un punto decimal; sin signos, comas, "e" ni ceros a la izquierda.
export function sanitizeDecimal(raw, maxInt, maxDec) {
  const s = String(raw ?? "").replace(/[^\d.]/g, "");
  const dot = s.indexOf(".");
  let int = dot === -1 ? s : s.slice(0, dot);
  int = int.replace(/^0+(?=\d)/, "").slice(0, maxInt);
  if (dot === -1 || maxDec <= 0) return int;
  const dec = s
    .slice(dot + 1)
    .replace(/\./g, "")
    .slice(0, maxDec);
  return `${int === "" ? "0" : int}.${dec}`;
}

export function sanitizeAmount(raw) {
  return sanitizeDecimal(raw, AMOUNT_INT_DIGITS, AMOUNT_DECIMALS);
}

export function sanitizeInteger(raw, maxDigits) {
  return String(raw ?? "")
    .replace(/\D/g, "")
    .replace(/^0+(?=\d)/, "")
    .slice(0, maxDigits);
}

// 10 dígitos. Si se pega con lada país (52 / 521) se normaliza igual que el backend.
export function sanitizePhone(raw) {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("52")) d = d.slice(2);
  else if (d.length === 13 && d.startsWith("521")) d = d.slice(3);
  return d.slice(0, PHONE_DIGITS);
}

// Letras (con acentos), espacios y . ' - ; sin números ni símbolos como "+".
export function sanitizeName(raw) {
  return String(raw ?? "")
    .replace(/[^\p{L}\p{M}\s.'’-]/gu, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^\s+/, "")
    .slice(0, MAX_NAME_LEN);
}

function stripControl(s) {
  // eslint-disable-next-line no-control-regex
  return String(s ?? "").replace(/[\u0000-\u001F\u007F]/g, "");
}

export function sanitizeText(raw, maxLen) {
  return stripControl(raw).replace(/\s{2,}/g, " ").replace(/^\s+/, "").slice(0, maxLen);
}

export function sanitizeConcept(raw) {
  return sanitizeText(raw, MAX_CONCEPT_LEN);
}

export function sanitizePremio(raw) {
  return sanitizeText(raw, MAX_PREMIO_LEN);
}

// Códigos reales: WIN-XXXXXXXX y SPEND-XXXXXXXX.
export function sanitizeCouponCode(raw) {
  return String(raw ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, COUPON_MAX_LEN);
}

export function parseAmount(str) {
  if (str === "" || str === "." || str == null) return NaN;
  return Number(str);
}

export function validateAmount(str) {
  const n = parseAmount(str);
  const msg = `El monto debe ser mayor a $0.00 y máximo ${formatMXN(MAX_AMOUNT_MXN)}.`;
  if (!Number.isFinite(n)) return "Ingresa el monto a cobrar.";
  if (n < MIN_AMOUNT_MXN || n > MAX_AMOUNT_MXN) return msg;
  return "";
}

export function validatePhone(digits) {
  return String(digits ?? "").length === PHONE_DIGITS ? "" : "Ingresa un celular válido de 10 dígitos.";
}

export function validateConcept(str) {
  const len = String(str ?? "").trim().length;
  return len >= 1 && len <= MAX_CONCEPT_LEN
    ? ""
    : `El concepto debe tener entre 1 y ${MAX_CONCEPT_LEN} caracteres.`;
}
