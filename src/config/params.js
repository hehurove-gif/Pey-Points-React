// Parámetros dependientes del entorno (URL del API). Antes vivían dentro del <script> del HTML.
import { HOST_TO_API, STORAGE_KEY_API, DEFAULT_LOCAL_API } from "./hosts.js";
import { validateApiUrl } from "../utils/input.js";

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

function clean(url) {
  return String(url).trim().replace(/\/+$/, "");
}

// Prioridad: ?api= > URL guardada > VITE_API_URL > dominio conocido > localhost.
// No se usa window.location.origin: en `npm run dev` apunta a :5173 y no es el backend.
export function resolveApiBase() {
  const fromQuery = new URLSearchParams(window.location.search).get("api");
  // Una URL mal formada (en el enlace o ya guardada) se ignora en vez de romper la app.
  const usable = (url) => !validateApiUrl(url, window.location.protocol);
  if (fromQuery && usable(clean(fromQuery))) {
    const value = clean(fromQuery);
    storeApiBase(value);
    return value;
  }
  const stored = readStoredApiBase();
  if (stored && usable(clean(stored))) return clean(stored);
  if (import.meta.env.VITE_API_URL) return clean(import.meta.env.VITE_API_URL);
  return HOST_TO_API[window.location.hostname] ?? DEFAULT_LOCAL_API;
}
