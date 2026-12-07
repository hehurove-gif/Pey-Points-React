const WS_TEXT = {
  connecting: () => "WS: conectando...",
  open: (url) => `WS activo (${url})`,
  error: () => "WS: error de red",
  closed: () => "WS: desconectado",
};

const WS_DOT = { connecting: "", open: "ok", error: "err", closed: "err" };

function healthDot(ok) {
  if (ok === null) return "";
  return ok ? "ok" : "err";
}

export function Header({ health, wsState, wsUrl, baseUrl }) {
  return (
    <header className="app-header">
      <div className="brand">
        <h1>PeyPoints · Consola Interactiva CoDi &amp; Lealtad</h1>
        <span>
          Operación en tiempo real de cobros CoDi (PN/QR), Standard Webhooks, Motor de Lealtad y
          WebSockets
        </span>
      </div>
      <div className="toolbar">
        <div className="badge">
          <span className={`dot ${healthDot(health.ok)}`} />
          <span>{health.label}</span>
        </div>
        <div className="badge">
          <span className={`dot ${WS_DOT[wsState]}`} />
          <span>{WS_TEXT[wsState](wsUrl)}</span>
        </div>
        <a className="btn-link" href={`${baseUrl}/docs`} target="_blank" rel="noopener noreferrer">
          Swagger /docs
        </a>
      </div>
    </header>
  );
}
