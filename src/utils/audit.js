// Auditoría técnica. El navegador NO puede verificar firmas (necesitaría el secreto):
// el semáforo solo deduce qué hizo el servidor a partir del evento que recibió.
const IVA = 0.16;

export function signatureStatus(data, peyMode) {
  const raw = data?.raw_audit_payload;
  if (!raw) return { cls: "neu", title: "Sin datos", detail: "El evento no incluye el payload del webhook." };
  if (raw.metadata?.simulated || raw.data?.metadata?.simulated) {
    return { cls: "wait", title: "Pago simulado", detail: "Generado por el simulador: el servidor no verificó ninguna firma." };
  }
  if (peyMode !== "test" && peyMode !== "live") {
    return { cls: "wait", title: "Firmado, en modo de prueba", detail: "Pasó la verificación HMAC, pero el secreto puede ser el de prueba, que es público." };
  }
  return { cls: "ok", title: "Firma verificada por el servidor", detail: "El webhook pasó la verificación HMAC-SHA256 antes de procesarse." };
}

const money = (n) => Math.round(n * 100) / 100;
const positive = (v) => Math.max(0, Number(v) || 0);

// Ahorro neto = comisión de terminal que no se paga (con IVA) menos el costo de los premios.
export function netSavings({ ventas, comisionPct, premios }) {
  const comision = money(positive(ventas) * (positive(comisionPct) / 100) * (1 + IVA));
  const neto = money(comision - positive(premios));
  return { comision, neto, anual: money(neto * 12) };
}

export function sessionSavings(events) {
  return money(events.reduce((sum, e) => sum + positive(e.data?.ahorro_comision_mxn), 0));
}
