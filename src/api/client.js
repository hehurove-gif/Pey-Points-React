// Cliente HTTP y URL del WebSocket del backend.

export function normalizeBaseUrl(value, fallback) {
  const clean = (value || "").trim().replace(/\/+$/, "");
  return clean || fallback;
}

export function buildWsUrl(baseUrl) {
  const proto = baseUrl.startsWith("https://") ? "wss://" : "ws://";
  const host = baseUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  return `${proto}${host}/ws/tablero`;
}

// Devuelve una función apiFetch(path, options) ligada a una URL base.
export function createApiFetch(baseUrl) {
  return async function apiFetch(path, options = {}) {
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg =
        typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail || data);
      throw new Error(`HTTP ${res.status}: ${msg}`);
    }
    return data;
  };
}

// Endpoints del backend agrupados (mismos paths que dev_console.html).
export const endpoints = {
  health: () => "/health",
  productos: () => "/api/productos",
  ordenes: (limit) => `/api/ordenes?limit=${limit}`,
  cobrar: () => "/api/ordenes/cobrar",
  expirar: (ref) => `/api/ordenes/${encodeURIComponent(ref)}/expirar`,
  reenviar: (ref) => `/api/ordenes/${encodeURIComponent(ref)}/reenviar`,
  simularPago: (ref) => `/api/dev/simular-pago/${encodeURIComponent(ref)}`,
  cliente: (tel) => `/api/clientes/${encodeURIComponent(tel)}`,
  canjear: (codigo) => `/api/recompensas/${encodeURIComponent(codigo)}/canjear`,
  negocioConfig: () => "/api/negocio/config",
};
