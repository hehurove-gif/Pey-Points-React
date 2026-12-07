import { formatMxn } from "../utils/format";

function Cupones({ cupones, onCanjear }) {
  if (!cupones.length) {
    return <div className="muted mt-4">Sin cupones pendientes de canje.</div>;
  }
  return cupones.map((cp) => (
    <div key={cp.codigo_cupon} className="cupon-item">
      <div>
        <strong className="mono cupon-codigo">{cp.codigo_cupon}</strong>
        <br />
        <span className="muted">{cp.descripcion}</span>
      </div>
      <button className="small success" onClick={() => onCanjear(cp.codigo_cupon)}>
        Canjear
      </button>
    </div>
  ));
}

function Detalle({ cliente, error, onCanjear }) {
  if (error) return <span className="muted">{error}</span>;
  if (!cliente) return <div className="muted">Consultando expediente...</div>;

  const p = cliente.progreso;
  return (
    <>
      <div>
        <strong>{cliente.nombre}</strong> (<span className="mono">{cliente.telefono}</span>) · Nivel:{" "}
        <strong>{p.nivel_vip}</strong>
      </div>
      <div className="muted mt-6">
        Visitas:{" "}
        <strong>
          {p.visitas_acumuladas}/{p.visitas_meta}
        </strong>{" "}
        · Puntos: <strong>{p.puntos_saldo}</strong> · Gasto acum.:{" "}
        <strong>
          {formatMxn(p.gasto_acumulado_mxn)} / {formatMxn(p.meta_mxn)}
        </strong>
      </div>
      <div className="mt-10">
        <label>Cupones Activos</label>
        <Cupones cupones={cliente.cupones_activos} onCanjear={onCanjear} />
      </div>
    </>
  );
}

export function ClienteExpediente({ tel, onTelChange, onConsultar, cliente, error, onCanjear }) {
  return (
    <section className="card col-5">
      <h2>
        <span>4. Expediente de Lealtad &amp; Cupones</span>
        <button className="small" onClick={() => onConsultar(tel)}>
          Consultar teléfono
        </button>
      </h2>
      <div className="row">
        <div>
          <label htmlFor="expTelInput">Teléfono a consultar</label>
          <input
            id="expTelInput"
            type="text"
            value={tel}
            onChange={(e) => onTelChange(e.target.value)}
          />
        </div>
      </div>
      <div>
        <Detalle cliente={cliente} error={error} onCanjear={onCanjear} />
      </div>
    </section>
  );
}
