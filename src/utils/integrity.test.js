import { test } from "node:test";
import assert from "node:assert/strict";
import { connectionLabel, isSimulatedCharge, paymentWarning, redact } from "./integrity.js";

test("redact oculta datos sensibles en cualquier nivel", () => {
  const out = redact({ data: { telefono: "7221234567", raw: { metadata: { clabe: "000000000000001234" } } }, n: 1 });
  assert.equal(out.data.telefono, "••••4567");
  assert.equal(out.data.raw.metadata.clabe, "••••1234");
  assert.equal(out.n, 1);
});

test("paymentWarning detecta monto distinto y doble confirmación", () => {
  const ok = { monto_mxn: 65, pey_transaction_id: "a", raw_audit_payload: { amount: 65 } };
  assert.equal(paymentWarning(ok), "");
  assert.equal(paymentWarning(ok, "a"), "");
  assert.match(paymentWarning(ok, "b"), /ya estaba confirmado/);
  assert.match(paymentWarning({ ...ok, raw_audit_payload: { amount: 0.01 } }), /no coincide/);
  assert.equal(paymentWarning({ monto_mxn: 65 }), "");
});

test("el modo simulado nunca se anuncia como cobro real", () => {
  assert.match(connectionLabel(true, "mock").text, /simulado/);
  assert.equal(connectionLabel(true, "live").ok, true);
  assert.equal(isSimulatedCharge("pey_tx_abc", "live"), true);
  assert.equal(isSimulatedCharge("pey_tx_abc", "mock"), false);
});
