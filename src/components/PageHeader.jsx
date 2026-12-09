import { useApp } from "../context/AppContext";
import { connectionLabel } from "../utils/integrity";

// Estado de conexión: WebSocket (en vivo) + API/base de datos (/health).
export function ConnectionPill() {
  const { connected, backend } = useApp();
  const h = backend.health;
  const link = connectionLabel(connected, h.pey_mode);
  const apiDown = h.status === "down";
  const dbText = apiDown
    ? "Servidor no disponible"
    : h.status === "ok"
      ? "Servidor en línea"
      : "Verificando servidor…";
  return (
    <span className="pill-group">
      <span className="pill">
        <i className={`dot${link.ok ? "" : " wait"}`} />
        {link.text}
      </span>
      <span className="pill">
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
