import { useEffect, useState } from "react";
import {
  AMOUNT_DECIMALS,
  AMOUNT_INT_DIGITS,
  MAX_AMOUNT_MXN,
  MAX_CONCEPT_LEN,
  PHONE_DIGITS,
} from "../config/constants";
import { useApp } from "../context/AppContext";
import { useCountdown } from "../hooks/useCountdown";
import { CopyButton } from "../components/CopyButton";
import { Icons } from "../components/Icons";
import { MoneyInput } from "../components/MoneyInput";
import { ConnectionPill, PageHeader } from "../components/PageHeader";
import { Alert, Avatar, Badge, InputBox, QRBox, Stamps } from "../components/Ui";
import {
  calcSavings,
  formatCountdown,
  formatMXN,
  formatMXNShort,
  formatNumber,
  formatPhone,
  formatTime,
  pluralWord,
} from "../utils/format";
import { isSimulatedCharge } from "../utils/integrity";
import { validateConcept, validateName, validatePhone } from "../utils/input";

function Steps({ children }) {
  return <div className="steps-list">{children}</div>;
}
function Step({ n, state = "", title, hint, muted, right }) {
  return (
    <div className={`step-row ${state}`}>
      <span className="step-num">{state === "done" ? "✓" : n}</span>
      <div className="step-body">
        {muted ? <b className="step-muted">{title}</b> : <b>{title}</b>}
        {hint && <span className="hint">{hint}</span>}
      </div>
      {right}
    </div>
  );
}

function KnownClient({ lookup }) {
  const { negocio } = useApp();
  if (lookup.loading) {
    return <div className="known-client"><span className="hint">Buscando expediente del cliente…</span></div>;
  }
  if (lookup.client) {
    const c = lookup.client;
    const modo = c.modo || negocio.config?.modo_lealtad || "VISITS";
    const goal = c.visitas_meta || 5;
    const sub =
      modo === "POINTS"
        ? `${formatNumber(c.puntos_saldo)} puntos · Nivel ${c.nivel_vip || "Bronce"}`
        : `${pluralWord(c.visitas, "visita", "visitas")} · ${formatMXN(c.gasto)} acumulado`;
    return (
      <div className="known-client">
        <Avatar name={c.nombre} phone={c.telefono} />
        <div className="known-info">
          <b>{c.nombre || formatPhone(c.telefono)}</b>
          <div className="hint">{sub}</div>
        </div>
        {modo === "VISITS" ? (
          <Stamps current={c.visitas % goal} goal={goal} />
        ) : (
          <Badge cls="neu">{c.nivel_vip || "Cliente"}</Badge>
        )}
      </div>
    );
  }
  if (lookup.notFound) {
    return (
      <div className="known-client">
        <Avatar>+</Avatar>
        <div className="known-info">
          <b>Cliente nuevo</b>
          <div className="hint">Se creará su expediente al confirmar este cobro.</div>
        </div>
      </div>
    );
  }
  return null;
}

function ChargeForm() {
  const { charge: c, productos, backend } = useApp();
  const phoneLen = c.telefono.length;
  const savings = c.amountValid ? calcSavings(c.amountNum) : 0;
  const nameLocked = c.lookup.client; // el backend ignora el nombre de un teléfono ya registrado

  // El error de un campo aparece al salir de él, no mientras se escribe por primera vez.
  const [touched, setTouched] = useState({});
  const touch = (k) => () => setTouched((t) => ({ ...t, [k]: true }));
  const phoneError =
    phoneLen === PHONE_DIGITS || (touched.telefono && phoneLen > 0) ? validatePhone(c.telefono) : "";
  const conceptError = touched.concepto ? validateConcept(c.concepto) : "";
  const nameError = touched.nombre ? validateName(c.nombre) : "";

  return (
    <div className="grid-2">
      <form
        className="card"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          c.submit();
        }}
      >
        {productos.error && (
          <Alert
            kind="wait"
            action={<button type="button" className="toast-act" onClick={productos.reload}>Reintentar</button>}
          >
            {productos.error}
          </Alert>
        )}

        <div className="field">
          <span className="lbl">Producto</span>
          <div className="chips">
            {productos.loading ? (
              <span className="hint">Cargando productos del catálogo…</span>
            ) : (
              productos.productos.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`chip${!c.customMode && c.selectedProductId === p.id ? " on" : ""}`}
                  onClick={() => c.selectProduct(p)}
                >
                  <span>{p.nombre}</span>
                  <em>{formatMXNShort(p.precio_mxn)}</em>
                </button>
              ))
            )}
            <button type="button" className={`chip${c.customMode ? " on" : ""}`} onClick={c.enableCustom}>
              Otro monto
            </button>
          </div>
        </div>

        {c.customMode && (
          <div className="field two-col">
            <div>
              <label className="lbl" htmlFor="inpMonto">Monto (MXN)</label>
              <InputBox invalid={!!c.amountError}>
                <span>$</span>
                <MoneyInput
                  id="inpMonto"
                  placeholder="0.00"
                  value={c.monto}
                  maxInt={AMOUNT_INT_DIGITS}
                  decimals={AMOUNT_DECIMALS}
                  autoFocus
                  aria-invalid={!!c.amountError}
                  aria-describedby="montoHint"
                  onChange={c.setMonto}
                />
              </InputBox>
              <div id="montoHint" className={`hint${c.amountError ? " hint-bad" : ""}`}>
                {c.amountError || `Máximo ${formatMXN(MAX_AMOUNT_MXN)}`}
              </div>
            </div>
            <div>
              <label className="lbl" htmlFor="inpConcepto">Concepto</label>
              <InputBox invalid={!!conceptError}>
                <input
                  id="inpConcepto"
                  type="text"
                  maxLength={MAX_CONCEPT_LEN}
                  placeholder="Ej. Café y pan"
                  value={c.concepto}
                  aria-invalid={!!conceptError}
                  onBlur={touch("concepto")}
                  onChange={(e) => c.setConcepto(e.target.value)}
                />
                <span className="hint">{c.concepto.length}/{MAX_CONCEPT_LEN}</span>
              </InputBox>
              {conceptError && <div className="hint hint-bad">{conceptError}</div>}
            </div>
          </div>
        )}

        <div className="field">
          <label className="lbl" htmlFor="inpTelefono">Celular del cliente (10 dígitos)</label>
          <InputBox invalid={!!phoneError}>
            <input
              id="inpTelefono"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="722 123 4567"
              value={formatPhone(c.telefono)}
              aria-invalid={!!phoneError}
              onBlur={touch("telefono")}
              onChange={(e) => c.setTelefono(e.target.value)}
            />
            {phoneLen === PHONE_DIGITS ? (
              <Badge cls={phoneError ? "bad" : "ok"}>{phoneError ? "Revisar" : "10 dígitos"}</Badge>
            ) : (
              <span className="hint">{phoneLen}/{PHONE_DIGITS}</span>
            )}
          </InputBox>
          {phoneError && <div className="hint hint-bad">{phoneError}</div>}
        </div>

        <div>
          <KnownClient lookup={c.lookup} />
        </div>

        {c.lookup.notFound && (
          <div className="field">
            <label className="lbl" htmlFor="inpNombre">Nombre del cliente (opcional)</label>
            <InputBox invalid={!!nameError}>
              <input
                id="inpNombre"
                type="text"
                autoComplete="off"
                placeholder="Ej. Ana López"
                value={c.nombre}
                aria-invalid={!!nameError}
                onBlur={touch("nombre")}
                onChange={(e) => c.setNombre(e.target.value)}
              />
            </InputBox>
            {nameError && <div className="hint hint-bad">{nameError}</div>}
          </div>
        )}
        {nameLocked && <div className="hint">El nombre de un cliente ya registrado no se modifica desde aquí.</div>}

        <div className="field">
          <span className="lbl">Cómo cobrar</span>
          <div className="seg" role="group" aria-label="Canal de cobro CoDi">
            <button type="button" className={c.canal === "PN" ? "on" : ""} onClick={() => c.setCanal("PN")}>
              Notificación al banco
            </button>
            <button type="button" className={c.canal === "QR" ? "on" : ""} onClick={() => c.setCanal("QR")}>
              Código QR
            </button>
          </div>
        </div>

        <div className="save-banner">
          <span>0% de comisión con CoDi</span>
          <span>Ahorras {formatMXN(savings)}</span>
        </div>

        {c.formError && <Alert kind="bad" role="alert">{c.formError}</Alert>}
        {backend.health.status === "down" && (
          <Alert kind="wait" role="status">No hay conexión con el servidor. Verifica la URL del API o tu red.</Alert>
        )}

        <button type="submit" className="btn b-brand" disabled={c.submitting}>
          {c.submitting ? "Enviando cobro…" : `Cobrar ${c.amountValid ? formatMXN(c.amountNum) : ""}`}
        </button>
      </form>

      <section className="card card-soft">
        <h2>Así avanzará el cobro</h2>
        <div className="hint mb-16">
          Cada paso aparece solo cuando ocurre de verdad en CoDi y en tu servidor. Sin barras de porcentaje inventadas.
        </div>
        <Steps>
          <Step n="1" title="Cobro enviado" muted />
          <Step n="2" title="Esperando aprobación en su banco (hasta 6 min)" muted />
          <Step n="3" title="Pago confirmado por el servidor" muted />
          <Step n="4" title="Beneficio aplicado al cliente" muted />
        </Steps>
      </section>
    </div>
  );
}

function WaitingStage() {
  const { charge: c, backend, dev } = useApp();
  const ord = c.activeOrder;
  const expired = c.phase === "expired";
  const secs = useCountdown(c.endsAt);

  useEffect(() => {
    if (c.phase === "waiting" && c.endsAt && secs === 0) c.expireByTimeout();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secs, c.phase, c.endsAt]);

  return (
    <div className={`flow-stage grid-2${c.blurring ? " blurring" : ""}`}>
      <section className="card">
        <div className="row-between top">
          <div className="min0">
            <div className="lbl">Cobro a {ord.cliente || formatPhone(ord.telefono)}</div>
            <div className="amt">{formatMXNShort(ord.monto_mxn)} <small>MXN</small></div>
            <div className="hint mt-4">{ord.concepto} · Ref {ord.num_ref}</div>
          </div>
          {expired ? <Badge cls="neu">Expirada</Badge> : <Badge cls="wait">Pendiente</Badge>}
        </div>

        <div className="save-banner mt-14">
          <span>0% de comisión con CoDi</span>
          <span>Ahorras {formatMXN(ord.ahorro_comision_mxn)}</span>
        </div>

        {isSimulatedCharge(ord.pey_transaction_id, backend.health.pey_mode) && (
          <Alert kind="bad" role="alert">Este cobro no llegó a Pey: el servidor lo simuló. Revisa su API key.</Alert>
        )}

        {ord.canal === "QR" && !expired && <QRBox data={ord.qrData} />}

        {expired && <Alert kind="wait" role="status">{ord.expiredMsg || "El cobro expiró sin confirmarse."}</Alert>}

        <div className="btn-row mt-12">
          {expired ? (
            <>
              <button type="button" className="btn b-line" onClick={c.resend}>Reenviar cobro</button>
              <button type="button" className="btn b-brand" onClick={c.reset}>Nuevo cobro</button>
            </>
          ) : (
            <button type="button" className="btn b-bad" onClick={c.cancel}>Cancelar cobro</button>
          )}
        </div>
        {backend.devAllowed && dev.open && !expired && (
          <button type="button" className="btn b-neutral mt-10" onClick={() => dev.simulatePayment(ord.num_ref)}>
            Simular aprobación (Dev)
          </button>
        )}
      </section>

      <section className="card card-soft" role="status" aria-live="polite">
        <h2>Estado real del cobro</h2>
        <Steps>
          <Step n="1" state="done" title="Cobro enviado" hint={formatTime(ord.sentAt)} />
          <Step
            n="2"
            state={expired ? "expired" : "active"}
            title={expired ? "Cobro expirado" : "Esperando aprobación en su banco"}
            hint={expired ? "Puedes reenviar o crear un cobro nuevo" : "Pídele al cliente confirmar en su app bancaria"}
            right={!expired && <span className="countdown">{formatCountdown(secs)}</span>}
          />
          <Step n="3" title="Pago recibido" muted />
          <Step n="4" title="Beneficio aplicado" muted />
        </Steps>
      </section>
    </div>
  );
}

function SuccessStage() {
  const { charge: c, warnings } = useApp();
  const ord = c.activeOrder;
  const warning = warnings[ord.num_ref];
  const cupon = warning ? null : ord.cupon;
  const done = c.coupon.state === "redeemed" || c.coupon.state === "saved";
  const alertKind = c.coupon.state === "redeemed" ? "ok" : c.coupon.state === "error" ? "bad" : "wait";

  return (
    <div className={`flow-stage success-wrap${c.exiting ? " choreo-exit" : ""}`}>
      <section className="card choreo-in center">
        {c.latePaymentWarning && <Alert kind="wait" role="alert">{c.latePaymentWarning}</Alert>}

        {warning ? <Alert kind="bad" role="alert">{warning}</Alert> : <div className="success-check">{Icons.check}</div>}
        <div className="success-amount">
          <div className="amt">{formatMXNShort(ord.monto_mxn)} <small>MXN</small></div>
          <div className="mt-8"><Badge cls={warning ? "bad" : "ok"}>{warning ? "Revisar" : "Aprobada"}</Badge></div>
        </div>

        <div className="success-meta mt-12">
          <div className="hint">
            {ord.cliente || formatPhone(ord.telefono)} · {ord.num_ref} · {formatTime(ord.paidAt)}
          </div>
          <div className="save-banner mt-14">
            <span>0% de comisión con CoDi</span>
            <span>Ahorraste {formatMXN(ord.ahorro_comision_mxn)}</span>
          </div>
          {ord.beneficio_otorgado && <div className="hint benefit">{ord.beneficio_otorgado}</div>}
        </div>

        {cupon && (
          <div className="success-coupon mt-14">
            <div className="coupon-box">
              <div>
                <div className="lbl mb-2">Cupón ganado</div>
                <b>{cupon.descripcion}</b>
              </div>
              <span className="coupon-code">{cupon.codigo}</span>
              <CopyButton text={cupon.codigo} />
            </div>
            {c.coupon.msg && <Alert kind={alertKind} role="status">{c.coupon.msg}</Alert>}
            {!done && c.coupon.state !== "redeemed" && (
              <div className="btn-row">
                <button type="button" className="btn b-ok" disabled={c.coupon.state === "redeeming"} onClick={c.redeemActive}>
                  {c.coupon.state === "redeeming" ? "Canjeando…" : "Canjear ahora"}
                </button>
                <button type="button" className="btn b-neutral" onClick={c.saveActiveCoupon}>
                  Guardar para después
                </button>
              </div>
            )}
          </div>
        )}

        <div className="mt-18">
          <button type="button" className="btn b-brand" onClick={c.reset}>Nuevo cobro</button>
        </div>
      </section>
    </div>
  );
}

export function CobrarScreen() {
  const { charge, negocio } = useApp();
  return (
    <>
      <PageHeader title="Nuevo cobro" sub={negocio.config?.nombre_negocio || "PeyPoints"}>
        <ConnectionPill />
      </PageHeader>
      {charge.phase === "form" && <ChargeForm />}
      {(charge.phase === "waiting" || charge.phase === "expired") && charge.activeOrder && <WaitingStage />}
      {charge.phase === "success" && charge.activeOrder && <SuccessStage />}
    </>
  );
}
