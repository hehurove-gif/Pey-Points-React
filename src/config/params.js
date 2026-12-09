// Parámetros dependientes del entorno (URL del API). Antes vivían dentro del <script> del HTML.
import { HOST_TO_API, STORAGE_KEY_API, DEFAULT_LOCAL_API } from "./hosts.js";
import { pickApiBase } from "../utils/apiBase.js";

export function readStoredApiBase() {
  try {
    return localStorage.getItem(STORAGE_KEY_API);
  } catch {
    return null;
  }
}

export function storeApiBase(value) {
  try {
    localStorage.setItem(STORAGE_KEY_API, value);
  } catch {
    /* almacenamiento no disponible */
  }
}

// En desarrollo: ?api= > URL guardada > VITE_API_URL > dominio conocido > localhost.
// En el build de producción solo cuentan VITE_API_URL, el dominio conocido y localhost.
export function resolveApiBase() {
  const allowOverride = import.meta.env.DEV;
  const query = new URLSearchParams(window.location.search).get("api");
  const value = pickApiBase({
    query,
    stored: readStoredApiBase(),
    envUrl: import.meta.env.VITE_API_URL,
    hostname: window.location.hostname,
    protocol: window.location.protocol,
    allowOverride,
    hosts: HOST_TO_API,
    fallback: DEFAULT_LOCAL_API,
  });
  if (allowOverride && query && value === query.trim().replace(/\/+$/, "")) storeApiBase(value);
  return value;
}
