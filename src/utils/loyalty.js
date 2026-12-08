// Traduce entre la configuración del backend ({modo_lealtad, regla_json, activo})
// y el formulario de la pantalla "Programa de lealtad".
// La UI original enviaba campos planos (meta_visitas, ...) que el PUT real no acepta.
import { LOYALTY_DEFAULTS, LOYALTY_LIMITS, MAX_PREMIO_LEN } from "../config/constants.js";
import { hasContent } from "./input.js";

const round = (n, d) => Math.round(n * 10 ** d) / 10 ** d;

export function configToForm(cfg) {
  const modo = String(cfg?.modo_lealtad || "VISITS").toUpperCase();
  const r = cfg?.regla_json && typeof cfg.regla_json === "object" ? cfg.regla_json : {};
  return {
    modo,
    visitas_meta: String(r.visitas_meta ?? LOYALTY_DEFAULTS.visitas_meta),
    porcentaje: String(
      r.porcentaje_cashback != null ? round(Number(r.porcentaje_cashback) * 100, 2) : LOYALTY_DEFAULTS.porcentaje,
    ),
    meta_mxn: String(r.meta_mxn ?? LOYALTY_DEFAULTS.meta_mxn),
    umbral_plata: String(r.umbral_plata ?? LOYALTY_DEFAULTS.umbral_plata),
    umbral_oro: String(r.umbral_oro ?? LOYALTY_DEFAULTS.umbral_oro),
    premio: String(r.premio_descripcion ?? LOYALTY_DEFAULTS.premio),
  };
}

// `previa` es la regla guardada del mismo modo: se conservan claves que la UI no edita
// (p. ej. monto_minimo_ticket).
export function formToRegla(form, previa = {}) {
  switch (form.modo) {
    case "VISITS":
      return { ...previa, visitas_meta: Number(form.visitas_meta), premio_descripcion: form.premio.trim() };
    case "POINTS":
      return { ...previa, porcentaje_cashback: round(Number(form.porcentaje) / 100, 4) };
    case "SPEND_GOAL":
      return { ...previa, meta_mxn: Number(form.meta_mxn), premio_descripcion: form.premio.trim() };
    case "MEMBERSHIP":
      return { ...previa, umbral_plata: Number(form.umbral_plata), umbral_oro: Number(form.umbral_oro) };
    default:
      return { ...previa };
  }
}

function inRange(raw, { min, max }, label, unit = "") {
  const n = Number(raw);
  if (raw === "" || !Number.isFinite(n)) return `Ingresa ${label}.`;
  if (n < min || n > max) return `${label[0].toUpperCase()}${label.slice(1)} debe estar entre ${min} y ${max}${unit}.`;
  return "";
}

// Devuelve { campo: mensaje } solo para los campos del modo activo.
export function validateLoyaltyForm(form) {
  const errors = {};
  const set = (k, msg) => {
    if (msg) errors[k] = msg;
  };
  switch (form.modo) {
    case "VISITS":
      set("visitas_meta", inRange(form.visitas_meta, LOYALTY_LIMITS.visitas_meta, "las visitas para ganar"));
      set("premio", premioError(form.premio));
      break;
    case "POINTS":
      set("porcentaje", inRange(form.porcentaje, LOYALTY_LIMITS.porcentaje, "el porcentaje", " %"));
      break;
    case "SPEND_GOAL":
      set("meta_mxn", inRange(form.meta_mxn, LOYALTY_LIMITS.meta_mxn, "la meta de gasto", " MXN"));
      set("premio", premioError(form.premio));
      break;
    case "MEMBERSHIP": {
      set("umbral_plata", inRange(form.umbral_plata, LOYALTY_LIMITS.umbral, "el umbral Plata"));
      set("umbral_oro", inRange(form.umbral_oro, LOYALTY_LIMITS.umbral, "el umbral Oro"));
      if (!errors.umbral_plata && !errors.umbral_oro && Number(form.umbral_oro) <= Number(form.umbral_plata)) {
        errors.umbral_oro = "El umbral Oro debe ser mayor que el de Plata.";
      }
      break;
    }
    default:
      errors.modo = "Elige un modo de recompensa.";
  }
  return errors;
}

function premioError(premio) {
  const len = String(premio ?? "").trim().length;
  return len >= 1 && len <= MAX_PREMIO_LEN && hasContent(premio)
    ? ""
    : `Describe el premio (1 a ${MAX_PREMIO_LEN} caracteres).`;
}
