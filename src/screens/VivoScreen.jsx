import NumberFlow from "@number-flow/react";
import { useRef, useState } from "react";
import { ORDER_FILTERS } from "../config/constants";
import { useApp } from "../context/AppContext";
import { useFlip } from "../hooks/useFlip";
import { Icons } from "../components/Icons";
import { PageHeader } from "../components/PageHeader";
import { Alert, Avatar, Badge } from "../components/Ui";
import { formatMXN, formatPhone, pluralKey, pluralWord } from "../utils/format";
import { mapBackendState } from "../utils/normalize";

// Corto a propósito: se ve varias veces al día y es un dato que se está leyendo.
const FLOW_TIMING = { duration: 280, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };
const MONEY = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

function Total({ value, ready, ...props }) {
  if (!ready) return "—";
  return <NumberFlow locales="es-MX" value={value} transformTiming={FLOW_TIMING} spinTiming={FLOW_TIMING} {...props} />;
}

export function VivoScreen() {
  const { orders, connected, openOrder, setTab, warnings } = useApp();
  const [filter, setFilter] = useState("ALL");
  const listRef = useRef(null);

  const all = orders.ordenes;
  const filtered = all.filter((o) => filter === "ALL" || mapBackendState(o.estado).key === filter);
  const approved = all.filter((o) => mapBackendState(o.estado).key === "APPROVED");
  const approvedTotal = approved.reduce((acc, o) => acc + (Number(o.monto_mxn) || 0), 0);
  const pending = all.filter((o) => mapBackendState(o.estado).key === "PENDING").length;

  useFlip(listRef, filtered.map((o) => `${o.num_ref}:${o.estado}`).join("|"));

  let content;
  if (orders.loading) {
    content = (
      <>
        <div className="skel" />
        <div className="skel" />
        <div className="skel" />
      </>
    );
  } else if (orders.error) {
    content = (
      <Alert
        kind="bad"
        role="alert"
        action={<button type="button" className="toast-act" onClick={() => orders.load(false)}>Reintentar</button>}
      >
        {orders.error}
      </Alert>
    );
  } else if (filtered.length === 0) {
    content = (
      <div className="empty-state">
        <div className="empty-icon">{Icons.vivo}</div>
        <b>{all.length === 0 ? "Aún no hay cobros" : "Sin cobros en este filtro"}</b>
        <div className="hint">Cuando cobres con CoDi, el pago aparecerá aquí al instante.</div>
        {all.length === 0 && (
          <button type="button" className="btn b-brand btn-auto" onClick={() => setTab("cobrar")}>
            Hacer el primer cobro
          </button>
        )}
      </div>
    );
  } else {
    content = (
      <div ref={listRef}>
        {filtered.map((o) => {
          const st = mapBackendState(o.estado);
          const name = o.cliente_nombre || (o.telefono ? formatPhone(o.telefono) : "Cliente");
          return (
            <button
              key={o.num_ref}
              type="button"
              data-ref={o.num_ref}
              className={`order-item clickable${orders.newRefs.has(o.num_ref) ? " entering" : ""}`}
              onClick={() => openOrder(o.num_ref)}
            >
              <Avatar name={name} phone={o.telefono} />
              <div className="order-main">
                <b>{name}</b>
                <small>
                  {o.telefono ? formatPhone(o.telefono) : "Sin teléfono"} · {o.concepto || o.num_ref}
                </small>
              </div>
              <div className="order-right">
                <strong>{formatMXN(o.monto_mxn)}</strong>
                <Badge cls={warnings[o.num_ref] ? "bad" : st.cls}>{warnings[o.num_ref] ? "Revisar" : st.label}</Badge>
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Pagos en vivo"
        sub={`${pluralWord(all.length, "cobro registrado", "cobros registrados")} · ${pluralWord(pending, "pendiente", "pendientes")}`}
      >
        <span className="pill">
          <i className={`dot${connected ? "" : " wait"}`} />
          {connected ? "En vivo" : "Reconectando"}
        </span>
      </PageHeader>

      <section className="card stats-card">
        <div className="row-gap wrap big-gap">
          <div>
            <div className="amt amt-md">
              <Total value={approved.length} ready={!orders.loading} />
            </div>
            <div className="hint">{pluralKey(approved.length) === "one" ? "cobro aprobado" : "cobros aprobados"}</div>
          </div>
          <div>
            <div className="amt amt-md">
              <Total value={approvedTotal} ready={!orders.loading} format={MONEY} prefix="$" suffix=" MXN" />
            </div>
            <div className="hint">total cobrado en la lista</div>
          </div>
        </div>
        <div className="chips" role="group" aria-label="Filtrar por estado">
          {ORDER_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`chip${filter === f.key ? " on" : ""}`}
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      <section className="card" aria-live="polite">{content}</section>
    </>
  );
}
