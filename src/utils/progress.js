// Balance y avance hacia la meta según el modo de lealtad (reglas de loyalty_engine.py).
const HISTORY_LIMIT = 10; // GET /api/clientes/{tel} solo devuelve los últimos 10 pagos

const clamp = (n) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));

export function loyaltyProgress(client, regla = {}) {
  const modo = client.modo || "VISITS";

  if (modo === "POINTS") {
    return { modo, label: "Saldo de puntos", value: client.puntos_saldo, money: false, goal: null };
  }
  if (modo === "SPEND_GOAL") {
    const meta = client.meta_mxn || 500;
    return {
      modo, label: "Gasto acumulado", value: client.gasto, money: true,
      goal: { target: meta, ratio: clamp(client.gasto / meta), remaining: Math.max(0, meta - client.gasto) },
    };
  }
  if (modo === "MEMBERSHIP") {
    const pagos = client.historial.length;
    const nivel = client.nivel_vip || "BRONCE";
    const plata = Number(regla.umbral_plata) || 5;
    const oro = Number(regla.umbral_oro) || 10;
    const base = { modo, label: "Pagos registrados", value: pagos, money: false, capped: pagos >= HISTORY_LIMIT };
    if (nivel === "ORO") return { ...base, goal: { target: oro, ratio: 1, remaining: 0, next: null } };
    // Con el historial al tope no se conoce el total: no se inventa un avance.
    if (base.capped) return { ...base, goal: null };
    const next = nivel === "PLATA" ? "Oro" : "Plata";
    const target = nivel === "PLATA" ? oro : plata;
    return { ...base, goal: { target, ratio: clamp(pagos / target), remaining: Math.max(0, target - pagos), next } };
  }
  const meta = client.visitas_meta || 5;
  return {
    modo: "VISITS", label: "Visitas del ciclo", value: client.visitas, money: false,
    goal: { target: meta, ratio: clamp(client.visitas / meta), remaining: Math.max(0, meta - client.visitas) },
  };
}
