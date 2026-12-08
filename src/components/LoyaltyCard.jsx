import NumberFlow from "@number-flow/react";
import { useApp } from "../context/AppContext";
import { formatMXN, formatNumber, formatPhone, pluralWord } from "../utils/format";
import { loyaltyProgress } from "../utils/progress";
import { MODE_META } from "../config/constants";
import { Avatar, Badge, Stamps } from "./Ui";

function goalText(p) {
  if (!p.goal) {
    return p.capped ? "10 pagos o más: el servidor no envía el total." : "Este modo no tiene meta: los puntos se acumulan.";
  }
  const { remaining, next } = p.goal;
  if (p.modo === "SPEND_GOAL") return `Faltan ${formatMXN(remaining)} de ${formatMXN(p.goal.target)}`;
  if (p.modo === "MEMBERSHIP") {
    return next ? `${pluralWord(remaining, "pago", "pagos")} para nivel ${next}` : "Nivel máximo alcanzado";
  }
  return `${pluralWord(remaining, "visita", "visitas")} para la recompensa`;
}

// Tarjeta de lealtad: se refresca sola cuando el WebSocket confirma un pago de este cliente.
export function LoyaltyCard({ client }) {
  const { connected, negocio } = useApp();
  const p = loyaltyProgress(client, negocio.config?.regla_json);
  const pct = p.goal ? Math.round(p.goal.ratio * 100) : 0;

  return (
    <div className="loyalty-card">
      <div className="row-between top">
        <div className="row-gap top min0">
          <Avatar name={client.nombre} phone={client.telefono} />
          <div className="min0">
            <b className="client-name">{client.nombre || formatPhone(client.telefono)}</b>
            <div className="hint">{formatPhone(client.telefono)} · {MODE_META[p.modo]?.title}</div>
          </div>
        </div>
        <Badge cls={connected ? "ok" : "wait"}>{connected ? "En vivo" : "Reconectando"}</Badge>
      </div>

      <div className="lbl mt-14">{p.label}</div>
      <NumberFlow
        className="loyalty-balance"
        locales="es-MX"
        value={p.value}
        format={p.money ? { style: "currency", currency: "MXN" } : { maximumFractionDigits: 2 }}
      />

      {p.goal && (
        <div
          className="goal-track"
          role="progressbar"
          aria-label="Avance hacia la meta"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <div className="goal-fill" style={{ transform: `scaleX(${p.goal.ratio})` }} />
        </div>
      )}
      <div className="hint mt-8">{goalText(p)}</div>
      {p.modo === "VISITS" && <Stamps current={client.visitas} goal={client.visitas_meta} />}

      <div className="hint mt-8">
        Nivel {client.nivel_vip || "Estándar"} · {formatNumber(client.puntos_saldo)} puntos · {formatMXN(client.gasto)} acumulado
      </div>
    </div>
  );
}
