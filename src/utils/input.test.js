import test from "node:test";
import assert from "node:assert/strict";
import {
  sanitizeAmount,
  sanitizeCouponCode,
  sanitizeInteger,
  sanitizeName,
  sanitizePhone,
  validateAmount,
  validateApiUrl,
  validateCommission,
  validateConcept,
  validateCouponCode,
  validateName,
  validatePhone,
  validatePhoneLength,
} from "./input.js";
import { validateLoyaltyForm } from "./loyalty.js";

test("monto: rechaza + y otros símbolos (caso '++67')", () => {
  assert.equal(sanitizeAmount("++67"), "67");
  assert.equal(sanitizeAmount("-5"), "5");
  assert.equal(sanitizeAmount("1e5"), "15");
});

test("monto: máximo 6 dígitos enteros y 2 decimales", () => {
  assert.equal(sanitizeAmount("1000000000000000000000"), "100000");
  assert.equal(sanitizeAmount("123456789"), "123456");
  assert.equal(sanitizeAmount("12.3456"), "12.34");
  assert.equal(sanitizeAmount("1.2.3"), "1.23");
});

test("monto: sin comas ni ceros a la izquierda; '.' inicial queda en 0.", () => {
  assert.equal(sanitizeAmount("1,234.50"), "1234.50");
  assert.equal(sanitizeAmount("007"), "7");
  assert.equal(sanitizeAmount("."), "0.");
  assert.equal(sanitizeAmount("00.5"), "0.5");
});

test("monto: debe ser mayor a 0 y máximo $100,000", () => {
  assert.match(validateAmount("0"), /mayor a \$0\.00 y máximo \$100,000\.00 MXN/);
  assert.match(validateAmount("0.00"), /mayor a \$0\.00/);
  assert.match(validateAmount("100000.01"), /máximo/);
  assert.match(validateAmount("999999"), /máximo/);
  assert.equal(validateAmount("0.01"), "");
  assert.equal(validateAmount("100000"), "");
  assert.match(validateAmount(""), /Ingresa/);
  assert.match(validateAmount("."), /Ingresa/);
});

test("teléfono: solo dígitos, máximo 10", () => {
  assert.equal(sanitizePhone("+52 (722) 123-4567"), "7221234567");
  assert.equal(sanitizePhone("72abc21"), "7221");
  assert.equal(sanitizePhone("72212345678999"), "7221234567");
});

test("teléfono: normaliza lada país pegada (52 / 521) como el backend", () => {
  assert.equal(sanitizePhone("527221234567"), "7221234567");
  assert.equal(sanitizePhone("5217221234567"), "7221234567");
  assert.equal(sanitizePhone("5211223344"), "5211223344"); // 10 dígitos que empiezan en 52
});

test("teléfono: validación de longitud", () => {
  assert.equal(validatePhone("7221234567"), "");
  assert.match(validatePhone("722123"), /10 dígitos/);
});

test("enteros de reglas: sin + ni signos, sin ceros a la izquierda", () => {
  assert.equal(sanitizeInteger("++5555555", 2), "55");
  assert.equal(sanitizeInteger("0005", 2), "5");
  assert.equal(sanitizeInteger("-3", 2), "3");
  assert.equal(sanitizeInteger("1.5", 2), "15");
});

test("nombre: letras y acentos, sin números ni '+'", () => {
  assert.equal(sanitizeName("María +52 José"), "María José");
  assert.equal(sanitizeName("  Ander   González"), "Ander González");
  assert.equal(sanitizeName("O'Connor-Díaz"), "O'Connor-Díaz");
  assert.equal(sanitizeName("a".repeat(150)).length, 100);
});

test("cupón: mayúsculas, solo A-Z 0-9 y guion", () => {
  assert.equal(sanitizeCouponCode(" win-1a2b3c4d "), "WIN-1A2B3C4D");
  assert.equal(sanitizeCouponCode("spend_+12"), "SPEND12");
});

test("concepto: entre 1 y 40 caracteres", () => {
  assert.equal(validateConcept("Latte Sin Culpa"), "");
  assert.match(validateConcept("   "), /entre 1 y 40/);
  assert.match(validateConcept("x".repeat(41)), /entre 1 y 40/);
});

test("teléfono para cobrar: rechaza números imposibles", () => {
  for (const n of ["0000000000", "1234567890", "9999999999", "0551234567"]) {
    assert.match(validatePhone(n), /no es un celular real/, n);
  }
  for (const n of ["7221234567", "5512345678", "2221112233"]) assert.equal(validatePhone(n), "", n);
});

test("teléfono para buscar: solo exige 10 dígitos", () => {
  assert.equal(validatePhoneLength("0000000000"), "");
  assert.match(validatePhoneLength("722123456"), /10 dígitos/);
});

test("concepto y premio: no bastan solo símbolos", () => {
  assert.match(validateConcept("..."), /letras o números/);
  assert.equal(validateConcept("2x1"), "");
  assert.equal(validateConcept("Café ☕"), "");
  const form = { modo: "VISITS", visitas_meta: "5", premio: "---" };
  assert.match(validateLoyaltyForm(form).premio, /Describe el premio/);
});

test("nombre: opcional, pero con al menos 2 letras si se escribe", () => {
  assert.equal(validateName(""), "");
  assert.equal(validateName("   "), "");
  assert.equal(validateName("Al"), "");
  assert.equal(validateName("Íñigo"), "");
  assert.match(validateName("A"), /2 letras/);
  assert.match(validateName(".-'"), /2 letras/);
});

test("cupón: solo el formato que genera el backend", () => {
  assert.equal(validateCouponCode("WIN-1A2B3C4D"), "");
  assert.equal(validateCouponCode("SPEND-0F9E8D7C"), "");
  assert.match(validateCouponCode(""), /Escribe/);
  for (const c of ["WIN", "WIN-", "WIN-123", "WIN-1A2B3C4DE", "WIN-ZZZZZZZZ", "GIFT-1A2B3C4D", "WIN1A2B3C4D"]) {
    assert.match(validateCouponCode(c), /no está completo/, c);
  }
});

test("URL del API: http(s) completa, sin extras y sin mezclar contenido", () => {
  assert.equal(validateApiUrl("http://localhost:8000"), "");
  assert.equal(validateApiUrl("https://api-hackathon.atomsdemo.com", "https:"), "");
  assert.equal(validateApiUrl("http://localhost:8000", "https:"), "");
  for (const u of ["", "abc", "localhost:8000", "javascript:alert(1)", "ftp://x.com"]) {
    assert.notEqual(validateApiUrl(u), "", u);
  }
  assert.match(validateApiUrl("https://user:pw@x.com"), /usuario/);
  assert.match(validateApiUrl("https://x.com/?a=1"), /usuario/);
  assert.match(validateApiUrl("http://x.com", "https:"), /https/);
});

test("comisión de terminal: entre 0 y 15 %", () => {
  assert.equal(validateCommission("0"), "");
  assert.equal(validateCommission("3.5"), "");
  assert.equal(validateCommission("15"), "");
  assert.match(validateCommission("15.01"), /entre 0 y 15/);
  assert.match(validateCommission("99"), /entre 0 y 15/);
  assert.match(validateCommission(""), /entre 0 y 15/);
});
