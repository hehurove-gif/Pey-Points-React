import test from "node:test";
import assert from "node:assert/strict";
import { netSavings, sessionSavings, signatureStatus } from "./audit.js";

test("el semáforo nunca marca verde un pago simulado o de prueba", () => {
  const sim = { raw_audit_payload: { metadata: { simulated: true } } };
  const real = { raw_audit_payload: { metadata: {} } };
  assert.equal(signatureStatus(sim, "live").cls, "wait");
  assert.equal(signatureStatus(real, "mock").cls, "wait");
  assert.equal(signatureStatus(real, undefined).cls, "wait");
  assert.equal(signatureStatus(real, "live").cls, "ok");
  assert.equal(signatureStatus({}, "live").cls, "neu");
});

test("ahorro neto usa 3.5% + IVA y resta los premios", () => {
  assert.deepEqual(netSavings({ ventas: "50000", comisionPct: "3.5", premios: "500" }), { comision: 2030, neto: 1530, anual: 18360 });
  assert.equal(netSavings({ ventas: "", comisionPct: "3.5", premios: "100" }).neto, -100);
});

test("suma el ahorro de los eventos recibidos", () => {
  assert.equal(sessionSavings([{ data: { ahorro_comision_mxn: 2.639 } }, { data: { ahorro_comision_mxn: 40.6 } }, { data: {} }]), 43.24);
});
