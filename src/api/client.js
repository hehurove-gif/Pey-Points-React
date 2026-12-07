// Cliente del backend (peypoints-backend). Un solo lugar para endpoints, errores y logging.
import { extractErrorDetail } from "../utils/normalize.js";

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status; // 0 = sin conexión
    this.data = data;
  }
}

export function buildWsUrl(baseUrl) {
  return `${baseUrl.replace(/^http/i, "ws")}/ws/tablero`;
}

// `onLog(label, payload)` alimenta el registro técnico del modo desarrollador.
export function createApi(baseUrl, onLog) {
  async function request(path, options = {}) {
    const method = options.method || "GET";
    let res;
    try {
      res = await fetch(`${baseUrl}${path}`, {
        ...options,
        headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      });
    } catch (err) {
      onLog?.(`${method} ${path} (sin conexión)`, String(err));
      throw new ApiError("No se pudo conectar con el servidor.", 0, null);
    }
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { raw: text };
    }
    onLog?.(`${method} ${path} (${res.status})`, data);
    if (!res.ok) throw new ApiError(extractErrorDetail(data, res.status), res.status, data);
    return data;
  }

  const post = (path, body) =>
    request(path, { method: "POST", ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const ref = encodeURIComponent;

  return {
    baseUrl,
    health: () => request("/health"),
    productos: () => request("/api/productos"),
    ordenes: (limit) => request(`/api/ordenes?limit=${limit}`),
    cobrar: (payload) => post("/api/ordenes/cobrar", payload),
    reenviar: (numRef) => post(`/api/ordenes/${ref(numRef)}/reenviar`),
    expirar: (numRef) => post(`/api/ordenes/${ref(numRef)}/expirar`),
    // El backend real recibe la referencia en la URL (la UI original la mandaba en el body).
    simularPago: (numRef) => post(`/api/dev/simular-pago/${ref(numRef)}`),
    cliente: (telefono) => request(`/api/clientes/${ref(telefono)}`),
    canjear: (codigo) => post(`/api/recompensas/${ref(codigo)}/canjear`),
    getConfig: () => request("/api/negocio/config"),
    putConfig: (body) => request("/api/negocio/config", { method: "PUT", body: JSON.stringify(body) }),
    // /health no informa si la simulación está habilitada; /dev-console responde 403 si no lo está.
    async devAvailable() {
      try {
        const res = await fetch(`${baseUrl}/dev-console`);
        return res.ok;
      } catch {
        return false;
      }
    },
  };
}
