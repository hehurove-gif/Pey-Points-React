import { useApp } from "../context/AppContext";

// Estado de conexión: WebSocket (en vivo) + API/base de datos (/health).
export function ConnectionPill({ liveLabel = "Conectado a CoDi", waitLabel = "Reconectando CoDi…" }) {
  const { connected, backend } = useApp();
  const h = backend.health;
  const apiDown = h.status === "down";
  const dbText = apiDown
    ? "Servidor no disponible"
    : h.status === "ok"
      ? `API y base de datos OK${h.db_backend ? ` (${h.db_backend})` : ""}`
      : "Verificando servidor…";
  return (
    <span className="pill-group">
      <span className="pill">
        <i className={`dot${connected ? "" : " wait"}`} />
        {connected ? liveLabel : waitLabel}
      </span>
      <span className="pill" title={h.pey_mode ? `Modo Pey: ${h.pey_mode}` : undefined}>
        <i className={`dot${h.status === "ok" ? "" : " wait"}`} />
        {dbText}
      </span>
    </span>
  );
}

export function PageHeader({ title, sub, children }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
      {children}
    </header>
  );
}
