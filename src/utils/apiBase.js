// Elige la URL del API. Función pura para poder probarla con `node --test`.
import { validateApiUrl } from "./input.js";

const clean = (url) => String(url).trim().replace(/\/+$/, "");

// `?api=` y la URL guardada solo valen en desarrollo (`allowOverride`): en producción, un enlace
// preparado podría apuntar la caja a un servidor ajeno y mostrar pagos falsos.
export function pickApiBase({ query, stored, envUrl, hostname, protocol, allowOverride, hosts, fallback }) {
  if (allowOverride) {
    for (const candidate of [query, stored]) {
      if (candidate && !validateApiUrl(clean(candidate), protocol)) return clean(candidate);
    }
  }
  if (envUrl) return clean(envUrl);
  return hosts[hostname] ?? fallback;
}
