// Defensas del lado de la caja ante fallos que solo el backend puede corregir de raíz.

const SENSITIVE = new Set(["clabe", "trackingKey", "bankAccountId", "apiKeyId", "telefono", "phoneNumber", "cliente_telefono"]);

// Oculta datos sensibles antes de pintarlos o copiarlos (los datos siguen viajando por la red).
export function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, SENSITIVE.has(k) && v ? `••••${String(v).slice(-4)}` : redact(v)]),
  );
}

// El backend marca como pagada una orden sin comparar el monto ni revisar si ya estaba pagada.
// `previousTx` es la transacción que ya confirmó esta misma orden, si la hubo.
export function paymentWarning(data, previousTx) {
  if (previousTx && data.pey_transaction_id && previousTx !== data.pey_transaction_id) {
    return "Este cobro ya estaba confirmado y llegó otro aviso de pago. Revisa en tu banco antes de entregar algo más.";
  }
  const raw = data.raw_audit_payload;
  const paid = Number(raw?.data?.amount ?? raw?.amount ?? NaN);
  const expected = Number(data.monto_mxn);
  if (Number.isFinite(paid) && Number.isFinite(expected) && Math.abs(paid - expected) >= 0.005) {
    return `El monto recibido ($${paid.toFixed(2)}) no coincide con el cobrado ($${expected.toFixed(2)}). No entregues el producto sin revisarlo.`;
  }
  return "";
}

// En modo test/live los identificadores reales vienen de Pey; "pey_tx_" lo inventa el backend
// cuando cayó a simulado (p. ej. sin API key).
export function isSimulatedCharge(txId, peyMode) {
  return (peyMode === "test" || peyMode === "live") && String(txId || "").startsWith("pey_tx_");
}

export function connectionLabel(connected, peyMode) {
  if (!connected) return { text: "Reconectando…", ok: false };
  if (peyMode === "mock") return { text: "Modo simulado: no se cobra dinero", ok: false };
  if (peyMode === "test") return { text: "Modo de prueba de Pey", ok: false };
  if (peyMode === "live") return { text: "Cobros CoDi reales", ok: true };
  return { text: "Conectado al servidor", ok: true };
}
