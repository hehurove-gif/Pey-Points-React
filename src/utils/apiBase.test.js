import { test } from "node:test";
import assert from "node:assert/strict";
import { pickApiBase } from "./apiBase.js";

const base = {
  query: "https://ajeno.example",
  stored: "https://guardado.example",
  envUrl: "",
  hostname: "front.example",
  protocol: "https:",
  hosts: { "front.example": "https://api.front.example" },
  fallback: "http://localhost:8000",
};

test("producción ignora ?api= y la URL guardada", () => {
  assert.equal(pickApiBase({ ...base, allowOverride: false }), "https://api.front.example");
  assert.equal(pickApiBase({ ...base, allowOverride: false, envUrl: "https://env.example/" }), "https://env.example");
});

test("desarrollo respeta ?api= y descarta URL mal formadas", () => {
  assert.equal(pickApiBase({ ...base, allowOverride: true }), "https://ajeno.example");
  assert.equal(pickApiBase({ ...base, allowOverride: true, query: "javascript:alert(1)" }), "https://guardado.example");
});
