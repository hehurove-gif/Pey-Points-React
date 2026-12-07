export function ConexionCard({ draft, onDraftChange, onApply, onReset, onPing }) {
  return (
    <section className="card col-12">
      <div className="row align-end">
        <div className="span-2">
          <label htmlFor="baseUrlInput">URL Base del Backend (API HTTPS / Subdominio)</label>
          <input
            id="baseUrlInput"
            type="text"
            placeholder="https://api-hackathon.atomsdemo.com"
            value={draft}
            onChange={(e) => onDraftChange(e.target.value)}
          />
        </div>
        <div className="btns">
          <button className="primary" onClick={onApply}>
            Conectar / Refrescar
          </button>
          <button onClick={onReset}>URL Oficial</button>
          <button onClick={onPing}>WS Ping</button>
        </div>
      </div>
    </section>
  );
}
