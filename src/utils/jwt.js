// Lectura del JWT en el navegador. NO verifica la firma (eso solo puede hacerlo el servidor):
// sirve para mostrar el usuario, decidir qué botones ver y cerrar sesión al expirar.
export function decodeJwt(token) {
  try {
    const part = String(token).split(".")[1];
    if (!part) return null;
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    return payload && typeof payload === "object" ? payload : null;
  } catch {
    return null;
  }
}

// Segundos que faltan para que expire (Infinity si el token no trae `exp`).
export function secondsToExpiry(payload, nowMs = Date.now()) {
  if (!payload || typeof payload.exp !== "number") return Infinity;
  return Math.floor(payload.exp - nowMs / 1000);
}

export function isExpired(payload, skewSeconds = 5, nowMs = Date.now()) {
  return secondsToExpiry(payload, nowMs) <= skewSeconds;
}

export function userFromToken(token) {
  const p = decodeJwt(token);
  if (!p) return null;
  return {
    usuario: String(p.sub ?? p.usuario ?? ""),
    rol: String(p.rol ?? p.role ?? "cajero").toLowerCase(),
    exp: typeof p.exp === "number" ? p.exp : null,
  };
}
