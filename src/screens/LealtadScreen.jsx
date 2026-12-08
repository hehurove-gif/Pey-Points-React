import { useEffect, useState } from "react";
import { LOYALTY_LIMITS, MAX_PREMIO_LEN, MODE_META } from "../config/constants";
import { useApp } from "../context/AppContext";
import { PageHeader } from "../components/PageHeader";
import { Alert, InputBox, Stamps } from "../components/Ui";
import { MoneyInput } from "../components/MoneyInput";
import { formatMXNShort } from "../utils/format";
import { sanitizeDecimal, sanitizeInteger, sanitizePremio } from "../utils/input";
import { configToForm, formToRegla, validateLoyaltyForm } from "../utils/loyalty";

function Field({ id, label, error, hint, children }) {
  return (
    <div className="field">
      <label className="lbl" htmlFor={id}>{label}</label>
      <InputBox invalid={!!error}>{children}</InputBox>
      {(error || hint) && <div className={`hint${error ? " hint-bad" : ""}`}>{error || hint}</div>}
    </div>
  );
}

export function LealtadScreen() {
  const { negocio } = useApp();
  const { config } = negocio;
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ ok: "", err: "" });

  useEffect(() => {
    if (config) setForm(configToForm(config));
  }, [config]);

  if (negocio.loading && !form) {
    return (
      <>
        <PageHeader title="Programa de lealtad" sub="Configura las reglas sin editar código ni JSON" />
        <div className="card"><div className="skel" /><div className="skel" /></div>
      </>
    );
  }
  if (!form) {
    return (
      <>
        <PageHeader title="Programa de lealtad" sub="Configura las reglas sin editar código ni JSON" />
        <Alert
          kind="bad"
          role="alert"
          action={<button type="button" className="toast-act" onClick={negocio.reload}>Reintentar</button>}
        >
          {negocio.error || "No pudimos cargar la configuración del negocio."}
        </Alert>
      </>
    );
  }

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
    setMsg({ ok: "", err: "" });
  };
  const setMode = (modo) => {
    // Al cambiar de modo se rehacen los campos desde la regla guardada de ese modo (si es el activo).
    setForm((f) => ({ ...f, modo }));
    setErrors({});
    setMsg({ ok: "", err: "" });
  };

  const save = async (e) => {
    e.preventDefault();
    const errs = validateLoyaltyForm(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setMsg({ ok: "", err: "" });
    try {
      const previa = config.modo_lealtad === form.modo ? config.regla_json || {} : {};
      await negocio.save({ modo_lealtad: form.modo, regla_json: formToRegla(form, previa), activo: config.activo ?? true });
      setMsg({ ok: "Programa de lealtad guardado.", err: "" });
    } catch (err) {
      setMsg({ ok: "", err: err.message });
    } finally {
      setSaving(false);
    }
  };

  const meta = MODE_META[form.modo];
  const lim = LOYALTY_LIMITS;

  return (
    <>
      <PageHeader title="Programa de lealtad" sub="Configura las reglas sin editar código ni JSON" />
      <div className="grid-2">
        <form className="card" onSubmit={save} noValidate>
          <div className="field">
            <label className="lbl" htmlFor="cfgNombre">Nombre del negocio</label>
            <InputBox>
              <input id="cfgNombre" type="text" value={config.nombre_negocio || ""} readOnly aria-readonly="true" />
            </InputBox>
            <div className="hint">El nombre lo define el servidor y no se modifica desde aquí.</div>
          </div>

          <div className="field">
            <span className="lbl">Modo de recompensa</span>
            <div className="chips">
              {Object.entries(MODE_META).map(([m, info]) => (
                <button
                  key={m}
                  type="button"
                  className={`chip${form.modo === m ? " on" : ""}`}
                  aria-pressed={form.modo === m}
                  onClick={() => setMode(m)}
                >
                  {info.title}
                </button>
              ))}
            </div>
            <div className="hint mt-8">{meta?.desc}</div>
          </div>

          {form.modo === "VISITS" && (
            <Field id="cfgVisitas" label="Visitas para ganar recompensa" error={errors.visitas_meta} hint={`Entre ${lim.visitas_meta.min} y ${lim.visitas_meta.max}`}>
              <input id="cfgVisitas" type="text" inputMode="numeric" value={form.visitas_meta}
                onChange={(e) => set("visitas_meta", sanitizeInteger(e.target.value, 2))} />
            </Field>
          )}
          {form.modo === "POINTS" && (
            <Field id="cfgPct" label="Porcentaje en puntos (%)" error={errors.porcentaje} hint={`Entre ${lim.porcentaje.min} y ${lim.porcentaje.max} %`}>
              <input id="cfgPct" type="text" inputMode="decimal" value={form.porcentaje}
                onChange={(e) => set("porcentaje", sanitizeDecimal(e.target.value, 2, 1))} />
            </Field>
          )}
          {form.modo === "SPEND_GOAL" && (
            <Field id="cfgMeta" label="Meta de gasto acumulado (MXN)" error={errors.meta_mxn} hint={`Entre ${formatMXNShort(lim.meta_mxn.min)} y ${formatMXNShort(lim.meta_mxn.max)}`}>
              <MoneyInput id="cfgMeta" value={form.meta_mxn} maxInt={6} decimals={0}
                onChange={(v) => set("meta_mxn", v)} />
            </Field>
          )}
          {form.modo === "MEMBERSHIP" && (
            <>
              <Field id="cfgPlata" label="Operaciones para nivel Plata" error={errors.umbral_plata}>
                <input id="cfgPlata" type="text" inputMode="numeric" value={form.umbral_plata}
                  onChange={(e) => set("umbral_plata", sanitizeInteger(e.target.value, 2))} />
              </Field>
              <Field id="cfgOro" label="Operaciones para nivel Oro" error={errors.umbral_oro}>
                <input id="cfgOro" type="text" inputMode="numeric" value={form.umbral_oro}
                  onChange={(e) => set("umbral_oro", sanitizeInteger(e.target.value, 2))} />
              </Field>
            </>
          )}
          {(form.modo === "VISITS" || form.modo === "SPEND_GOAL") && (
            <Field id="cfgPremio" label="Descripción del premio o cupón" error={errors.premio}>
              <input id="cfgPremio" type="text" maxLength={MAX_PREMIO_LEN} value={form.premio}
                onChange={(e) => set("premio", sanitizePremio(e.target.value))} />
              <span className="hint">{form.premio.length}/{MAX_PREMIO_LEN}</span>
            </Field>
          )}

          {msg.ok && <Alert kind="ok" role="status">{msg.ok}</Alert>}
          {msg.err && <Alert kind="bad" role="alert">{msg.err}</Alert>}

          <button type="submit" className="btn b-brand" disabled={saving}>
            {saving ? "Guardando reglas…" : "Guardar programa de lealtad"}
          </button>
        </form>

        <section className="card card-soft">
          <h2>Así lo verá tu cliente</h2>
          <div className="card mt-8">
            <div className="lbl">{config.nombre_negocio}</div>
            <b className="preview-title">
              {form.modo === "POINTS"
                ? `${form.porcentaje || 0} % en puntos por compra`
                : form.modo === "MEMBERSHIP"
                  ? `Plata a las ${form.umbral_plata || "—"} · Oro a las ${form.umbral_oro || "—"} operaciones`
                  : form.premio || "Recompensa especial"}
            </b>
            <div className="hint preview-sub">{meta?.title}</div>
            {form.modo === "VISITS" && (
              <Stamps current={Math.min(4, Number(form.visitas_meta) - 1 || 0)} goal={Number(form.visitas_meta) || 5} />
            )}
          </div>
        </section>
      </div>
    </>
  );
}
