// Adaptadores entre el contrato REAL del backend (schemas.py) y lo que usa la interfaz.
// La UI original asumía campos que no existen (p. ej. `telefono` en órdenes, `nuevo_cupon.codigo`).
import { sanitizePhone } from "./input.js";

export function mapBackendState(rawState) {
  const st = String(rawState || "PENDING").toUpperCase();
  if (st === "PAID" || st === "REWARDED") return { key: "APPROVED", label: "Aprobada", cls: "ok" };
  if (st === "EXPIRED") return { key: "EXPIRED", label: "Expirada", cls: "neu" };
  return { key: "PENDING", label: "Pendiente", cls: "wait" };
}

// GET /api/ordenes -> OrdenResumenResponse (cliente_telefono, creado_en...).
export function normalizeOrder(o) {
  return {
    num_ref: o.num_ref,
    cliente_nombre: o.cliente_nombre ?? o.cliente ?? "",
    telefono: sanitizePhone(o.cliente_telefono ?? o.telefono ?? ""),
    monto_mxn: Number(o.monto_mxn) || 0,
    canal: o.canal || "",
    estado: o.estado || "PENDING",
    concepto: o.concepto || "",
    beneficio_otorgado: o.beneficio_otorgado || "",
    ahorro_comision_mxn: o.ahorro_comision_mxn != null ? Number(o.ahorro_comision_mxn) : null,
    creado_en: o.creado_en ?? o.timestamp ?? null,
  };
}

// GET /api/clientes/{tel} -> ClienteExpedienteResponse (todo el progreso viene anidado).
export function normalizeExpediente(e) {
  const p = e.progreso || {};
  return {
    telefono: e.telefono,
    nombre: e.nombre,
    modo: e.modo_actual || "",
    nivel_vip: p.nivel_vip || "",
    visitas: Number(p.visitas_acumuladas) || 0,
    visitas_meta: Number(p.visitas_meta) || 5,
    puntos_saldo: Number(p.puntos_saldo) || 0,
    gasto: Number(p.gasto_acumulado_mxn) || 0,
    meta_mxn: Number(p.meta_mxn) || 0,
    cupones: (e.cupones_activos || []).map((c) => ({
      codigo: c.codigo_cupon,
      descripcion: c.descripcion,
      canjeado: Boolean(c.canjeado),
    })),
    historial: e.historial_reciente || [],
  };
}

// WS PAGO_CONFIRMADO: `nuevo_cupon` es un string (código) o null, no un objeto.
export function couponFromWs(nuevo, fallbackDescripcion = "") {
  if (!nuevo) return null;
  if (typeof nuevo === "string") {
    return { codigo: nuevo, descripcion: fallbackDescripcion || "Recompensa desbloqueada" };
  }
  const codigo = nuevo.codigo ?? nuevo.codigo_cupon;
  if (!codigo) return null;
  return { codigo, descripcion: nuevo.descripcion || fallbackDescripcion || "Recompensa desbloqueada" };
}

// Clientes únicos a partir de las órdenes recientes (el backend no tiene listado de clientes).
export function ordersToClients(ordenes, limit = 50) {
  const map = new Map();
  for (const o of ordenes) {
    if (o.telefono.length !== 10) continue;
    const prev = map.get(o.telefono);
    if (prev) {
      prev.cobros += 1;
      continue;
    }
    map.set(o.telefono, {
      telefono: o.telefono,
      nombre: o.cliente_nombre || o.telefono,
      ultimoMonto: o.monto_mxn,
      ultimoEstado: o.estado,
      cobros: 1,
    });
  }
  return Array.from(map.values()).slice(0, limit);
}

// FastAPI manda `detail` como string o como lista de errores de validación (422).
export function extractErrorDetail(data, status) {
  const detail = data && (data.detail ?? data.message ?? data.error);
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const msgs = detail.map((d) => (d && d.msg ? d.msg : JSON.stringify(d)));
    if (msgs.length) return msgs.join("; ");
  }
  if (detail) return JSON.stringify(detail);
  return `Error ${status}`;
}
