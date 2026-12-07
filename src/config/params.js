// Parámetros de la consola. Antes estaban mezclados dentro del <script> de dev_console.html.

export const STORAGE_KEY_BASE_URL = "peypoints_base_url";
export const DEFAULT_LOCAL_URL = "http://localhost:8000";

// Dominio donde se publica el front -> API correspondiente.
export const HOST_TO_API = {
  "hackathon.atomsdemo.com": "https://api-hackathon.atomsdemo.com",
  "peypoints.atomstech.info": "https://api-peypoints.atomstech.info",
};

// Prioridad: URL guardada por el usuario > VITE_API_URL > dominio conocido > localhost.
// (A diferencia de la consola original, aquí no se usa window.location.origin:
//  en `npm run dev` el origen es :5173 y no es el backend.)
export function detectInitialBaseUrl() {
  const saved = safeStorageGet(STORAGE_KEY_BASE_URL);
  if (saved) return saved;
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL;
  const fromHost = HOST_TO_API[window.location.hostname];
  if (fromHost) return fromHost;
  return DEFAULT_LOCAL_URL;
}

export function safeStorageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeStorageSet(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* almacenamiento no disponible: se ignora */
  }
}

// Reglas de ejemplo por modo de lealtad (/api/negocio/config).
export const PRESETS = {
  VISITS: { visitas_meta: 5, monto_minimo_ticket: 0.01, premio_descripcion: "Bebida Gratis de 12 oz" },
  POINTS: { porcentaje_cashback: 0.1 },
  SPEND_GOAL: { meta_mxn: 200.0, premio_descripcion: "Bono de $50 MXN en mostrador" },
  MEMBERSHIP: { umbral_plata: 3, umbral_oro: 6 },
};

export const MODOS_LEALTAD = [
  { value: "VISITS", label: "VISITS (Sellos por visita)" },
  { value: "POINTS", label: "POINTS (Cashback en puntos)" },
  { value: "SPEND_GOAL", label: "SPEND_GOAL (Meta de gasto acumulado)" },
  { value: "MEMBERSHIP", label: "MEMBERSHIP (Niveles VIP Bronce/Plata/Oro)" },
];

export const ESTADOS_PROGRAMA = [
  { value: "true", label: "Activo (Otorga recompensas)" },
  { value: "false", label: "Pausado (Solo confirma pagos CoDi)" },
];

export const CANALES = [
  { value: "PN", label: "PN · Notificación Push al Celular" },
  { value: "QR", label: "QR · Código QR en Mostrador" },
];

// Clientes de la semilla (seed.py) para pruebas rápidas.
export const SEED_CLIENTS = [
  { telefono: "7221234567", nombre: "Mauricio Martínez", etiqueta: "Mauricio (4/5 visitas)" },
  { telefono: "5511223344", nombre: "Ander González", etiqueta: "Ander (0/5 nuevo)" },
];

// Límites del backend (schemas.CobrarRequest).
export const LIMITES = {
  telefonoMax: 15,
  conceptoMax: 40,
  montoMin: 0.01,
};

export const ORDENES_LIMIT = 12;

export const DEFAULT_COBRO = {
  telefono: "7221234567",
  nombre: "Mauricio Martínez",
  monto: "65.00",
  canal: "PN",
  concepto: "Latte Sin Culpa",
};

export const DEFAULT_EXPEDIENTE_TEL = "7221234567";
