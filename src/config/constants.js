// Constantes puras (sin import.meta ni window) para poder probarlas con `node --test`.

// Reglas reales del backend (schemas.CobrarRequest y loyalty_engine).
export const SAVINGS_RATE = 0.0406; // 3.5% + IVA 16% = 4.06%
export const MIN_AMOUNT_MXN = 0.01;
export const MAX_AMOUNT_MXN = 100000;
export const AMOUNT_INT_DIGITS = 6; // "Límite de 6 dígitos" del documento de pruebas
export const AMOUNT_DECIMALS = 2;
export const MAX_CONCEPT_LEN = 40;
export const MAX_NAME_LEN = 100;
export const PHONE_DIGITS = 10;
export const COUPON_MAX_LEN = 24;
export const MAX_PREMIO_LEN = 80;

export const DEFAULT_EXPIRY_SECONDS = 360;
export const ORDERS_LIMIT = 100; // máximo que acepta GET /api/ordenes
export const WS_RECONNECT_MS = 3500;
export const WS_PING_MS = 25000;
export const DEV_LOG_MAX = 25;
export const AUDIT_MAX = 20;

export const TABS = [
  { id: "cobrar", label: "Cobrar", mobileLabel: "Cobrar", icon: "cobrar" },
  { id: "vivo", label: "Pagos en vivo", mobileLabel: "En vivo", icon: "vivo" },
  { id: "clientes", label: "Clientes", mobileLabel: "Clientes", icon: "clientes" },
  { id: "lealtad", label: "Programa de lealtad", mobileLabel: "Lealtad", icon: "lealtad" },
  { id: "auditoria", label: "Auditoría técnica", mobileLabel: "Auditoría", icon: "auditoria" },
];

export const CLIENT_TABS = [
  { id: "tarjeta", label: "Mi tarjeta", mobileLabel: "Mi tarjeta", icon: "clientes" },
];
export const ROLES = { admin: "Administrador", cliente: "Cliente" };

export const ORDER_FILTERS = [
  { key: "ALL", label: "Todas" },
  { key: "PENDING", label: "Pendientes" },
  { key: "APPROVED", label: "Aprobadas" },
  { key: "EXPIRED", label: "Expiradas" },
];

export const MODE_META = {
  VISITS: {
    title: "Sellos por visita",
    desc: "Cada compra confirmada suma 1 sello. Al llegar a la meta se emite un cupón.",
  },
  POINTS: {
    title: "Puntos por compra",
    desc: "El cliente acumula un porcentaje de cada pago en saldo de puntos.",
  },
  SPEND_GOAL: {
    title: "Meta de gasto",
    desc: "Al alcanzar el gasto acumulado definido, el cliente recibe su recompensa.",
  },
  MEMBERSHIP: {
    title: "Niveles VIP",
    desc: "Clasifica automáticamente en Bronce, Plata u Oro según el número de operaciones.",
  },
};

// Valores por defecto por modo (claves reales de regla_json que lee loyalty_engine).
export const LOYALTY_DEFAULTS = {
  visitas_meta: 5,
  porcentaje: 10, // porcentaje_cashback = 0.10
  meta_mxn: 500,
  umbral_plata: 5,
  umbral_oro: 10,
  premio: "Bebida gratis 12 oz",
};

export const LOYALTY_LIMITS = {
  visitas_meta: { min: 2, max: 20 },
  porcentaje: { min: 0.5, max: 50 },
  meta_mxn: { min: 50, max: MAX_AMOUNT_MXN },
  umbral: { min: 1, max: 99 },
};
