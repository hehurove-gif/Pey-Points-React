import test from "node:test";
import assert from "node:assert/strict";
import { loyaltyProgress } from "./progress.js";

const base = { modo: "VISITS", visitas: 4, visitas_meta: 5, gasto: 250, meta_mxn: 500, puntos_saldo: 12.5, nivel_vip: "BRONCE", historial: [{}, {}] };

test("visitas y gasto calculan avance y faltante", () => {
  assert.deepEqual(loyaltyProgress(base).goal, { target: 5, ratio: 0.8, remaining: 1 });
  assert.deepEqual(loyaltyProgress({ ...base, modo: "SPEND_GOAL" }).goal, { target: 500, ratio: 0.5, remaining: 250 });
});

test("puntos no tiene meta", () => {
  assert.equal(loyaltyProgress({ ...base, modo: "POINTS" }).goal, null);
});

test("niveles: siguiente umbral y sin inventar avance con historial al tope", () => {
  const m = { ...base, modo: "MEMBERSHIP" };
  assert.equal(loyaltyProgress(m, { umbral_plata: 4 }).goal.remaining, 2);
  assert.equal(loyaltyProgress({ ...m, historial: Array(10).fill({}) }, { umbral_oro: 20 }).goal, null);
  assert.equal(loyaltyProgress({ ...m, nivel_vip: "ORO" }).goal.ratio, 1);
});
