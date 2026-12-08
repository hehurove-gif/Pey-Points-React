import test from "node:test";
import assert from "node:assert/strict";
import { configToForm, formToRegla, validateLoyaltyForm } from "./loyalty.js";
import {
  couponFromWs,
  extractErrorDetail,
  mapBackendState,
  normalizeExpediente,
  normalizeOrder,
  ordersToClients,
} from "./normalize.js";
import { calcSavings, formatNumber, formatPhone, groupThousands } from "./format.js";

test("órdenes: toma cliente_telefono del backend (antes la lista de clientes salía vacía)", () => {
  const o = normalizeOrder({
    num_ref: "REF-1",
    cliente_nombre: "Mauricio Martínez",
    cliente_telefono: "7221234567",
    monto_mxn: 65,
    canal: "QR",
    estado: "PENDING",
    creado_en: "2026-12-06T10:00:00Z",
  });
  assert.equal(o.telefono, "7221234567");
  const clientes = ordersToClients([o, { ...o, num_ref: "REF-2" }]);
  assert.equal(clientes.length, 1);
  assert.equal(clientes[0].cobros, 2);
});

test("estados: PAID y REWARDED = Aprobada, EXPIRED = Expirada, resto Pendiente", () => {
  assert.equal(mapBackendState("REWARDED").label, "Aprobada");
  assert.equal(mapBackendState("PAID").key, "APPROVED");
  assert.equal(mapBackendState("EXPIRED").cls, "neu");
  assert.equal(mapBackendState("PENDING").label, "Pendiente");
});

test("cupón del WebSocket: acepta string (contrato real) y objeto", () => {
  assert.deepEqual(couponFromWs("WIN-ABCD1234", "Bebida gratis"), {
    codigo: "WIN-ABCD1234",
    descripcion: "Bebida gratis",
  });
  assert.equal(couponFromWs({ codigo_cupon: "SPEND-1", descripcion: "Bono" }).codigo, "SPEND-1");
  assert.equal(couponFromWs(null), null);
});

test("expediente: aplana progreso anidado y cupones", () => {
  const e = normalizeExpediente({
    telefono: "7221234567",
    nombre: "Mauricio",
    modo_actual: "VISITS",
    progreso: { visitas_acumuladas: 4, visitas_meta: 5, puntos_saldo: 0, gasto_acumulado_mxn: 245, meta_mxn: 500, nivel_vip: "BRONCE" },
    cupones_activos: [{ codigo_cupon: "WIN-1", descripcion: "Café", canjeado: false }],
    historial_reciente: [],
  });
  assert.equal(e.visitas, 4);
  assert.equal(e.visitas_meta, 5);
  assert.equal(e.cupones[0].codigo, "WIN-1");
});

test("errores 422 de FastAPI se muestran legibles", () => {
  assert.equal(extractErrorDetail({ detail: "Cupón no encontrado." }, 404), "Cupón no encontrado.");
  assert.equal(extractErrorDetail({ detail: [{ msg: "a" }, { msg: "b" }] }, 422), "a; b");
  assert.equal(extractErrorDetail(null, 500), "Error 500");
});

test("lealtad: la regla enviada usa las claves reales del backend", () => {
  const cfg = { modo_lealtad: "VISITS", regla_json: { visitas_meta: 5, monto_minimo_ticket: 0.01, premio_descripcion: "Bebida" } };
  const form = configToForm(cfg);
  assert.deepEqual(formToRegla({ ...form, visitas_meta: "8" }, cfg.regla_json), {
    visitas_meta: 8,
    monto_minimo_ticket: 0.01,
    premio_descripcion: "Bebida",
  });
  const pts = configToForm({ modo_lealtad: "POINTS", regla_json: { porcentaje_cashback: 0.07 } });
  assert.equal(pts.porcentaje, "7");
  assert.deepEqual(formToRegla(pts), { porcentaje_cashback: 0.07 });
});

test("lealtad: validaciones por modo", () => {
  const base = configToForm({ modo_lealtad: "VISITS", regla_json: {} });
  assert.deepEqual(validateLoyaltyForm(base), {});
  assert.ok(validateLoyaltyForm({ ...base, visitas_meta: "1" }).visitas_meta);
  assert.ok(validateLoyaltyForm({ ...base, visitas_meta: "" }).visitas_meta);
  assert.ok(validateLoyaltyForm({ ...base, visitas_meta: "21" }).visitas_meta);
  const m = configToForm({ modo_lealtad: "MEMBERSHIP", regla_json: {} });
  assert.ok(validateLoyaltyForm({ ...m, umbral_plata: "6", umbral_oro: "6" }).umbral_oro);
  assert.deepEqual(validateLoyaltyForm(m), {});
});

test("formato: ahorro 4.06%, teléfono con espacios, miles con comas", () => {
  assert.equal(calcSavings(65), 2.64);
  assert.equal(calcSavings(0), 0);
  assert.equal(formatPhone("7221234567"), "722 123 4567");
  assert.equal(groupThousands("1234567.5"), "1,234,567.5");
  assert.equal(groupThousands("100"), "100");
});

test("formatNumber separa miles y tolera valores inválidos", () => {
  assert.equal(formatNumber(12500.5), "12,500.5");
  assert.equal(formatNumber(undefined), "0");
});
