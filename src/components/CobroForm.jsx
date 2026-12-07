import { CANALES, LIMITES, SEED_CLIENTS } from "../config/params";
import { formatMxn } from "../utils/format";
import { StatusPill } from "./StatusPill";

function Resultado({ resultado }) {
  if (!resultado) {
    return <div className="muted">Aún no has emitido una orden en esta sesión.</div>;
  }
  if (resultado.error) {
    return <div className="muted">Error: {resultado.error}</div>;
  }
  const { orden } = resultado;
  return (
    <div className="muted">
      Orden creada: <strong className="mono">{orden.num_ref}</strong> · Estado:{" "}
      <StatusPill estado={orden.estado} /> · TX: <span className="mono">{orden.pey_transaction_id}</span>
    </div>
  );
}

export function CobroForm({
  form,
  onField,
  catalogo,
  prodIdx,
  onSelectProduct,
  onSeed,
  onSubmit,
  enviando,
  resultado,
  puedeSimular,
  onSimularUltima,
}) {
  const qr = resultado?.orden?.qr_data;

  return (
    <section className="card col-6">
      <h2>
        <span>1. Mostrador · Iniciar Cobro CoDi</span>
        <span className="btns">
          {SEED_CLIENTS.map((c) => (
            <button key={c.telefono} className="small" onClick={() => onSeed(c.telefono, c.nombre)}>
              {c.etiqueta}
            </button>
          ))}
        </span>
      </h2>

      <div className="row">
        <div>
          <label htmlFor="prodSelect">Producto del Catálogo</label>
          <select id="prodSelect" value={prodIdx} onChange={(e) => onSelectProduct(e.target.value)}>
            {catalogo.map((p, idx) => (
              <option key={p.id ?? idx} value={idx}>
                {p.nombre} — {formatMxn(p.precio_mxn)} MXN
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="canalSelect">Canal CoDi</label>
          <select id="canalSelect" value={form.canal} onChange={(e) => onField("canal", e.target.value)}>
            {CANALES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="row">
        <div>
          <label htmlFor="telInput">Teléfono Cliente (10 dígitos)</label>
          <input
            id="telInput"
            type="text"
            maxLength={LIMITES.telefonoMax}
            value={form.telefono}
            onChange={(e) => onField("telefono", e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="nombreInput">Nombre (si es nuevo)</label>
          <input
            id="nombreInput"
            type="text"
            value={form.nombre}
            onChange={(e) => onField("nombre", e.target.value)}
          />
        </div>
      </div>

      <div className="row">
        <div>
          <label htmlFor="montoInput">Monto MXN</label>
          <input
            id="montoInput"
            type="number"
            step="0.01"
            min={LIMITES.montoMin}
            value={form.monto}
            onChange={(e) => onField("monto", e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="conceptoInput">Concepto (máx. {LIMITES.conceptoMax} car.)</label>
          <input
            id="conceptoInput"
            type="text"
            maxLength={LIMITES.conceptoMax}
            value={form.concepto}
            onChange={(e) => onField("concepto", e.target.value)}
          />
        </div>
      </div>

      <div className="btns">
        <button className="primary" onClick={onSubmit} disabled={enviando}>
          {enviando ? "Enviando..." : "Emitir Cobro CoDi (/api/ordenes/cobrar)"}
        </button>
        <button className="success" onClick={onSimularUltima} disabled={!puedeSimular}>
          Simular Pago de Última Orden
        </button>
      </div>

      {qr && <div className="qr-preview mono">Cadena QR CoDi: {qr}</div>}
      <Resultado resultado={resultado} />
    </section>
  );
}
