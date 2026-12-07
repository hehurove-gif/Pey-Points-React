import { ESTADOS_PROGRAMA, MODOS_LEALTAD, PRESETS } from "../config/params";

export function ConfigLealtad({ config }) {
  const { modo, setModo, activo, setActivo, reglaText, setReglaText, status, aplicarPreset, guardar } =
    config;

  return (
    <section className="card col-12">
      <h2>
        <span>5. Motor de Lealtad Strategy (/api/negocio/config)</span>
        <span className="btns">
          {Object.keys(PRESETS).map((m) => (
            <button key={m} className="small" onClick={() => aplicarPreset(m)}>
              Preset {m}
            </button>
          ))}
        </span>
      </h2>

      <div className="row">
        <div>
          <label htmlFor="modoSelect">Modo Activo</label>
          <select id="modoSelect" value={modo} onChange={(e) => setModo(e.target.value)}>
            {MODOS_LEALTAD.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="activoSelect">Estado del Programa</label>
          <select id="activoSelect" value={activo} onChange={(e) => setActivo(e.target.value)}>
            {ESTADOS_PROGRAMA.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="span-2">
          <label htmlFor="reglaInput">Parámetros JSON de la Regla</label>
          <textarea
            id="reglaInput"
            rows={2}
            value={reglaText}
            onChange={(e) => setReglaText(e.target.value)}
          />
        </div>
      </div>

      <div className="btns">
        <button className="primary" onClick={guardar}>
          Guardar Regla de Lealtad
        </button>
        <span className="muted">{status}</span>
      </div>
    </section>
  );
}
