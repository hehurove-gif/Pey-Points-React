export function WsLog({ entries, onClear }) {
  return (
    <section className="card col-6">
      <h2>
        <span>2. Tablero Reactivo · WebSocket (/ws/tablero)</span>
        <button className="small" onClick={onClear}>
          Limpiar consola
        </button>
      </h2>
      <div className="log-box" role="log" aria-live="polite">
        {entries.map((e) => (
          <div key={e.id} className="log-entry">
            <span className="log-time">[{e.time}]</span>{" "}
            <span className={e.isPaid ? "log-paid" : "log-ev"}>{e.tag}</span>
            {"\n"}
            {e.text}
          </div>
        ))}
      </div>
      <div className="muted">
        Cuando Pey (o el simulador firmado con HMAC-SHA256) confirma un cobro en{" "}
        <span className="mono">/webhooks/pey</span>, el servidor transmite aquí{" "}
        <span className="mono">PAGO_CONFIRMADO</span> sin recargar.
      </div>
    </section>
  );
}
