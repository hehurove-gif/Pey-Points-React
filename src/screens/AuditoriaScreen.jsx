import { useState } from "react";
import { allExpanded, collapseAllNested, darkStyles, JsonView } from "react-json-view-lite";
import "react-json-view-lite/dist/index.css";
import { useApp } from "../context/AppContext";
import { CopyButton } from "../components/CopyButton";
import { MoneyInput } from "../components/MoneyInput";
import { PageHeader } from "../components/PageHeader";
import { Badge, InputBox } from "../components/Ui";
import { netSavings, sessionSavings, signatureStatus } from "../utils/audit";
import { formatMXN, formatTime } from "../utils/format";
import { redact } from "../utils/integrity";
import { validateCommission } from "../utils/input";

function Monitor() {
  const { auditEvents, backend } = useApp();
  const [selected, setSelected] = useState(null);
  const [expanded, setExpanded] = useState(true);
  const peyMode = backend.health.pey_mode;
  const current = auditEvents.find((e) => e.id === selected) || auditEvents[0];

  if (!current) {
    return (
      <section className="card">
        <h2>Payloads en vivo</h2>
        <div className="hint">
          Aún no llegan pagos. Aparecen aquí al confirmarse y solo se conservan mientras no recargues la página.
        </div>
      </section>
    );
  }
  const status = signatureStatus(current.data, peyMode);
  const safeMessage = redact(current.message);

  return (
    <section className="card">
      <h2>Payloads en vivo</h2>
      <div className="chips">
        {auditEvents.map((e) => (
          <button
            key={e.id}
            type="button"
            className={`chip${e.id === current.id ? " on" : ""}`}
            aria-pressed={e.id === current.id}
            onClick={() => setSelected(e.id)}
          >
            <span>{formatTime(e.receivedAt)}</span>
            <em>{formatMXN(e.data.monto_mxn)}</em>
          </button>
        ))}
      </div>

      <div className={`signal ${status.cls}`} role="status">
        <span className="signal-light" aria-hidden="true" />
        <div>
          <b>{status.title}</b>
          <div className="hint">{status.detail}</div>
        </div>
      </div>
      <div className="hint">Los webhooks rechazados no llegan al navegador, así que aquí no se listan.</div>

      <div className="row-between wrap mt-14">
        <Badge cls="neu">Modo Pey: {peyMode || "desconocido"}</Badge>
        <span className="row-gap">
          <button type="button" className="btn b-neutral btn-sm" onClick={() => setExpanded((v) => !v)}>
            {expanded ? "Contraer" : "Expandir"}
          </button>
          <CopyButton text={JSON.stringify(safeMessage, null, 2)} />
        </span>
      </div>
      <div className="json-box">
        <JsonView
          key={`${current.id}-${expanded}`}
          data={safeMessage}
          shouldExpandNode={expanded ? allExpanded : collapseAllNested}
          style={darkStyles}
          clickToExpandNode
        />
      </div>
    </section>
  );
}

function Calculator() {
  const { auditEvents } = useApp();
  const [form, setForm] = useState({ ventas: "50000", comisionPct: "3.5", premios: "0" });
  const result = netSavings(form);
  const commissionError = validateCommission(form.comisionPct);
  const money = (n) => (commissionError ? "—" : formatMXN(n));
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const field = (key, label, maxInt, decimals, error = "") => (
    <div className="field">
      <label className="lbl" htmlFor={`calc-${key}`}>{label}</label>
      <InputBox invalid={!!error}>
        <MoneyInput id={`calc-${key}`} value={form[key]} maxInt={maxInt} decimals={decimals} onChange={set(key)} />
      </InputBox>
      {error && <div className="hint hint-bad">{error}</div>}
    </div>
  );

  return (
    <section className="card card-soft">
      <h2>Calculadora de ahorro neto</h2>
      {field("ventas", "Ventas mensuales cobradas con CoDi (MXN)", 9, 2)}
      {field("comisionPct", "Comisión de la terminal bancaria (%, sin IVA)", 2, 2, commissionError)}
      {field("premios", "Costo mensual de los premios (MXN)", 9, 2)}
      <div className="detail-grid">
        <div>Comisión con terminal (+ IVA 16%): <b>{money(result.comision)}</b></div>
        <div>Comisión con CoDi: <b>{formatMXN(0)}</b></div>
      </div>
      <div className="lbl">Ahorro neto al mes</div>
      <div className={`amt${!commissionError && result.neto < 0 ? " hint-bad" : ""}`}>{money(result.neto)}</div>
      <div className="hint mt-8">Al año: {money(result.anual)}. Estimación; la comisión real depende de cada banco.</div>
      <div className="save-banner mt-14">
        <span>Pagos recibidos en esta sesión</span>
        <span>Ahorro: {formatMXN(sessionSavings(auditEvents))}</span>
      </div>
    </section>
  );
}

export function AuditoriaScreen() {
  return (
    <>
      <PageHeader title="Auditoría técnica" sub="Qué llegó del servidor y cuánto se ahorra en comisiones" />
      <div className="grid-2">
        <Monitor />
        <Calculator />
      </div>
    </>
  );
}
