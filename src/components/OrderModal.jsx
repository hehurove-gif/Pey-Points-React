import { useEffect } from "react";
import { useApp } from "../context/AppContext";
import { formatMXN, formatPhone } from "../utils/format";
import { mapBackendState } from "../utils/normalize";
import { Badge } from "./Ui";

export function OrderModal() {
  const { selectedOrder: o, closeOrder, api, orders, toasts } = useApp();

  useEffect(() => {
    if (!o) return undefined;
    const onKey = (e) => e.key === "Escape" && closeOrder();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [o, closeOrder]);

  if (!o) return null;
  const st = mapBackendState(o.estado);

  const resend = async () => {
    try {
      await api.reenviar(o.num_ref);
      toasts.show({ kind: "ok", title: "Cobro reenviado", subtitle: o.num_ref });
      orders.load(true);
      closeOrder();
    } catch (err) {
      toasts.show({ kind: "bad", title: "No se pudo reenviar", subtitle: err.message });
    }
  };
  const expire = async () => {
    try {
      await api.expirar(o.num_ref);
      toasts.show({ kind: "wait", title: "Cobro cancelado", subtitle: o.num_ref });
      orders.load(true);
      closeOrder();
    } catch (err) {
      toasts.show({ kind: "bad", title: "No se pudo cancelar", subtitle: err.message });
    }
  };

  return (
    <div
      className="drawer-backdrop"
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
            <button type="button" className="btn b-line" onClick={resend}>Reenviar</button>
          )}
          {st.key === "PENDING" && (
            <button type="button" className="btn b-bad" onClick={expire}>Cancelar cobro</button>
          )}
          <button type="button" className="btn b-neutral" onClick={closeOrder}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}
