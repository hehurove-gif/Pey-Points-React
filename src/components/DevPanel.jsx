import { useState } from "react";
import { useApp } from "../context/AppContext";
import { formatMXNShort } from "../utils/format";
import { mapBackendState } from "../utils/normalize";
import { InputBox } from "./Ui";

// Solo se muestra si el backend respondió que /dev-console está habilitado.
export function DevPanel() {
  const { backend, dev, apiBase, changeApiBase, orders, auth } = useApp();
  const [url, setUrl] = useState(apiBase);
  if (!backend.devAllowed || !dev.open || !auth.isAdmin) return null;
  const pending = orders.ordenes.filter((o) => mapBackendState(o.estado).key === "PENDING").slice(0, 5);

  return (
    <section className="dev-panel" aria-label="Modo desarrollador">
      <div className="row-between wrap">
        <b>Modo desarrollador (el backend permite simulación)</b>
        <span className="badge wait">ALLOW_DEV_SIMULATION</span>
      </div>
      <div className="row-gap wrap end">
        <div className="grow">
          <label className="lbl" htmlFor="devApiInput">URL del API</label>
          <InputBox>
            <input id="devApiInput" type="url" value={url} onChange={(e) => setUrl(e.target.value)} />
          </InputBox>
        </div>
        <button type="button" className="btn b-line btn-auto" onClick={() => changeApiBase(url)}>
          Aplicar URL
        </button>
      </div>
      {pending.length > 0 && (
        <div>
          <div className="lbl">Simular pago en órdenes pendientes</div>
          <div className="chips">
            {pending.map((o) => (
              <button key={o.num_ref} type="button" className="chip" onClick={() => dev.simulatePayment(o.num_ref)}>
                Simular {o.num_ref} ({formatMXNShort(o.monto_mxn)})
              </button>
            ))}
          </div>
        </div>
      )}
      <div>
        <div className="lbl">Registro técnico (REST / WebSocket)</div>
        <div className="dev-log">{dev.logs.join("\n\n") || "Sin eventos aún."}</div>
      </div>
    </section>
  );
}
