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

// Los navegadores no permiten cabeceras en WebSocket: el token viaja en la query.
export function buildWsUrl(baseUrl, token = "") {
  const url = `${baseUrl.replace(/^http/i, "ws")}/ws/tablero`;
  return token ? `${url}?token=${encodeURIComponent(token)}` : url;
}

// `onLog(label, payload)` alimenta el registro técnico del modo desarrollador.
// `auth` = { getToken(), onUnauthorized() } (opcional): añade `Authorization: Bearer` y avisa de 401.
export function createApi(baseUrl, onLog, auth = {}) {
  const authHeaders = () => {
    const t = auth.getToken?.();
    return t ? { Authorization: `Bearer ${t}` } : {};
  };

  async function request(path, options = {}) {
    const method = options.method || "GET";
    let res;
    try {
      res = await fetch(`${baseUrl}${path}`, {
        ...options,
        headers: { "Content-Type": "application/json", ...authHeaders(), ...(options.headers || {}) },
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
    if (!res.ok) {
      // 401 en una ruta protegida = sesión vencida o inválida (el login maneja su propio 401).
      if (res.status === 401 && !options.skipAuthRedirect) auth.onUnauthorized?.();
      throw new ApiError(extractErrorDetail(data, res.status), res.status, data);
    }
    return data;
  }

  const post = (path, body) =>
    request(path, { method: "POST", ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const ref = encodeURIComponent;

  return {
    baseUrl,
    health: () => request("/health"),
    // Contrato propuesto (ver docs/backend-jwt): POST /api/auth/login -> { access_token, token_type, rol, expira_en }
    login: (usuario, password) =>
      request("/api/auth/login", { method: "POST", body: JSON.stringify({ usuario, password }), skipAuthRedirect: true }),
    // ¿El backend exige sesión? 200 = abierto, 401 = requiere login. Otro error = no se sabe.
    async authRequired() {
      try {
        await request("/api/negocio/config", { skipAuthRedirect: true });
        return false;
      } catch (err) {
        if (err.status === 401) return true;
        throw err;
      }
    },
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
        const res = await fetch(`${baseUrl}/dev-console`, { headers: authHeaders() });
        return res.ok;
      } catch {
        return false;
      }
    },
  };
}
