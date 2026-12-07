import test from "node:test";
import assert from "node:assert/strict";
import { decodeJwt, isExpired, secondsToExpiry, userFromToken } from "./jwt.js";

const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const make = (payload) => `${b64u({ alg: "HS256", typ: "JWT" })}.${b64u(payload)}.firma`;

test("decodeJwt lee el payload (incluye acentos UTF-8)", () => {
  assert.equal(decodeJwt(make({ sub: "María" })).sub, "María");
});
test("decodeJwt devuelve null con tokens mal formados", () => {
  for (const t of ["", "abc", "a.b.c", "a..c", null, undefined]) assert.equal(decodeJwt(t), null);
});
test("expiración", () => {
  const now = 1_000_000_000_000;
  const p = { exp: now / 1000 + 60 };
  assert.equal(secondsToExpiry(p, now), 60);
  assert.equal(isExpired(p, 5, now), false);
  assert.equal(isExpired({ exp: now / 1000 + 3 }, 5, now), true);
  assert.equal(isExpired({ exp: now / 1000 - 1 }, 0, now), true);
  assert.equal(isExpired({}, 5, now), false); // sin exp = no expira en el cliente
});
test("userFromToken normaliza rol y usuario", () => {
  assert.deepEqual(userFromToken(make({ sub: "ana", rol: "ADMIN", exp: 10 })), { usuario: "ana", rol: "admin", exp: 10 });
  assert.equal(userFromToken(make({ sub: "caja" })).rol, "cajero");
  assert.equal(userFromToken("basura"), null);
});
