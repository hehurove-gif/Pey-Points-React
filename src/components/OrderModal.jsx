import { FocusTrap } from "focus-trap-react";
import { useEffect, useState } from "react";
import { useApp } from "../context/AppContext";
import { formatMXN, formatPhone } from "../utils/format";
import { mapBackendState } from "../utils/normalize";
import { Alert, Badge } from "./Ui";

const EXIT_MS = 150;

export function OrderModal() {
  const { selectedOrder, closeOrder, api, orders, toasts, warnings } = useApp();
  // Se conserva la última orden mientras dura la animación de salida.
  const [last, setLast] = useState(selectedOrder);
  if (selectedOrder && selectedOrder !== last) setLast(selectedOrder);
  const o = selectedOrder || last;
  const [busy, setBusy] = useState(false);
  const closing = !selectedOrder && Boolean(last);

  useEffect(() => {
    if (!closing) return undefined;
    const timer = setTimeout(() => setLast(null), EXIT_MS);
    return () => clearTimeout(timer);
  }, [closing]);

  // Con teclado se cierra al instante, sin animación.
  const closeNow = () => {
    setLast(null);
    closeOrder();
  };

  useEffect(() => {
    if (!selectedOrder) return undefined;
    const onKey = (e) => e.key === "Escape" && closeNow();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selectedOrder, closeOrder]);

  if (!o) return null;
  const st = mapBackendState(o.estado);

  const resend = async () => {
    setBusy(true);
    try {
      await api.reenviar(o.num_ref);
      toasts.show({ kind: "ok", title: "Cobro reenviado", subtitle: o.num_ref });
      orders.load(true);
      closeOrder();
    } catch (err) {
      toasts.show({ kind: "bad", title: "No se pudo reenviar", subtitle: err.message });
    } finally {
      setBusy(false);
    }
  };
  const expire = async () => {
    setBusy(true);
    try {
      await api.expirar(o.num_ref);
      toasts.show({ kind: "wait", title: "Cobro cancelado", subtitle: o.num_ref });
      orders.load(true);
      closeOrder();
    } catch (err) {
      toasts.show({ kind: "bad", title: "No se pudo cancelar", subtitle: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    // Mantiene el foco dentro del panel y lo devuelve al cerrar. Escape y el fondo ya se manejan aparte.
    <FocusTrap active={!closing} focusTrapOptions={{ escapeDeactivates: false, allowOutsideClick: true, fallbackFocus: ".drawer-backdrop" }}>
    <div
      tabIndex={-1}
      className={`drawer-backdrop${closing ? " closing" : ""}`}
      inert={closing}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalTitle"
      onClick={(e) => e.target === e.currentTarget && closeOrder()}
    >
      <div className="drawer-panel">
        <div className="row-between">
          <div>
            <div className="lbl" id="modalTitle">Detalle del cobro</div>
            <div className="amt amt-lg">{formatMXN(o.monto_mxn)}</div>
          </div>
          <Badge cls={st.cls}>{st.label}</Badge>
        </div>
        {warnings[o.num_ref] && <Alert kind="bad" role="alert">{warnings[o.num_ref]}</Alert>}
        <div className="detail-grid">
          <div><b>Cliente:</b> {o.cliente_nombre || "—"}</div>
          <div><b>Teléfono:</b> {o.telefono ? formatPhone(o.telefono) : "—"}</div>
          <div><b>Referencia:</b> <code>{o.num_ref || "—"}</code></div>
          {o.concepto && <div><b>Concepto:</b> {o.concepto}</div>}
          {o.canal && <div><b>Canal:</b> {o.canal === "QR" ? "Código QR" : "Notificación al banco"}</div>}
          {o.beneficio_otorgado && <div><b>Beneficio:</b> {o.beneficio_otorgado}</div>}
        </div>
        <div className="btn-row">
          {st.key === "EXPIRED" && (
            <button type="button" className="btn b-line" disabled={busy} onClick={resend}>Reenviar</button>
          )}
          {st.key === "PENDING" && (
            <button type="button" className="btn b-bad" disabled={busy} onClick={expire}>Cancelar cobro</button>
          )}
          <button type="button" className="btn b-neutral" onClick={(e) => (e.detail === 0 ? closeNow() : closeOrder())}>Cerrar</button>
        </div>
      </div>
    </div>
    </FocusTrap>
  );
}
