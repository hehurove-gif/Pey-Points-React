import { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext";
import { PageHeader } from "../components/PageHeader";
import { LoyaltyCard } from "../components/LoyaltyCard";
import { Alert, Badge, InputBox } from "../components/Ui";
import { formatPhone, pluralWord } from "../utils/format";
import { sanitizeCouponCode, sanitizePhone, validateCouponCode, validatePhoneLength } from "../utils/input";
import { normalizeExpediente, ordersToClients } from "../utils/normalize";

function Expediente({ c, onRedeem, busyCode }) {
  const active = c.cupones.filter((x) => !x.canjeado);
  return (
    <>
      <LoyaltyCard client={c} />
      {active.length > 0 && (
        <div className="mt-14">
          <div className="lbl">Cupones activos</div>
          {active.map((cp) => (
            <div className="coupon-box" key={cp.codigo}>
              <div className="min0">
                <b>{cp.descripcion}</b>
                <div className="hint"><span className="coupon-code coupon-sm">{cp.codigo}</span></div>
              </div>
              <button
                type="button"
                className="btn b-ok btn-sm"
                disabled={busyCode === cp.codigo}
                onClick={() => onRedeem(cp.codigo)}
              >
                Canjear
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export function ClientesScreen() {
  const { api, orders, coupons, lastPayment, connected } = useApp();
  const [phone, setPhone] = useState("");
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState(null); // {ok, msg}
  const [busy, setBusy] = useState("");

  const search = async (tel) => {
    const err = validatePhoneLength(tel);
    if (err) {
      setError(err);
      setClient(null);
      return;
    }
    setLoading(true);
    setError("");
    try {
      setClient(normalizeExpediente(await api.cliente(tel)));
    } catch (e) {
      setClient(null);
      setError(e.status === 404 ? "No encontramos un cliente con ese celular." : e.message);
    } finally {
      setLoading(false);
    }
  };

  // Refresco silencioso: pago confirmado de este cliente, o reconexión del WebSocket.
  const shownPhone = client?.telefono;
  const paymentRef = lastPayment?.telefono === shownPhone ? lastPayment?.num_ref : null;
  useEffect(() => {
    if (!shownPhone || !connected) return undefined;
    let cancelled = false;
    api
      .cliente(shownPhone)
      .then((c) => {
        // Si entretanto se buscó a otra persona, no se pisa.
        if (!cancelled) setClient((prev) => (prev?.telefono === shownPhone ? normalizeExpediente(c) : prev));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [api, shownPhone, paymentRef, connected]);

  const redeeming = useRef(false);
  const redeemCode = async (codigo) => {
    // Un doble clic mandaba dos canjes y el segundo tapaba el éxito con "ya fue canjeado".
    if (redeeming.current) return undefined;
    redeeming.current = true;
    setBusy(codigo);
    const res = await coupons.redeem(codigo);
    setStatus({ ok: res.ok, msg: res.message });
    setBusy("");
    redeeming.current = false;
    if (res.ok && client) search(client.telefono);
    return res;
  };

  const known = ordersToClients(orders.ordenes, 8);

  return (
    <>
      <PageHeader title="Clientes y cupones" sub="Consulta expedientes por número celular de 10 dígitos" />

      <div className="grid-2">
        <section className="card">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              search(phone);
            }}
          >
            <label className="lbl" htmlFor="inpClientSearch">Buscar por celular</label>
            <div className="row-gap wrap">
              <InputBox>
                <input
                  id="inpClientSearch"
                  type="tel"
                  inputMode="numeric"
                  placeholder="722 123 4567"
                  value={formatPhone(phone)}
                  onChange={(e) => {
                    setPhone(sanitizePhone(e.target.value));
                    setError("");
                  }}
                />
              </InputBox>
              <button type="submit" className="btn b-brand btn-auto btn-min" disabled={loading}>
                {loading ? "Buscando…" : "Buscar"}
              </button>
            </div>
          </form>

          {error && <Alert kind="wait" role="alert">{error}</Alert>}
          {client && <Expediente c={client} onRedeem={redeemCode} busyCode={busy} />}

          <div className="section-split">
            <div className="lbl">Listado de clientes</div>
            {known.length === 0 ? (
              <div className="hint">Aún no hay clientes con cobros registrados.</div>
            ) : (
              <>
                <div className="chips">
                  {known.map((k) => (
                    <button
                      key={k.telefono}
                      type="button"
                      className="chip"
                      onClick={() => {
                        setPhone(k.telefono);
                        search(k.telefono);
                      }}
                    >
                      <span>{k.nombre}</span>
                      <em>{pluralWord(k.cobros, "cobro", "cobros")}</em>
                    </button>
                  ))}
                </div>
                <div className="hint mt-8">
                  Se arma con los últimos 100 cobros; el servidor aún no tiene un listado completo de clientes.
                </div>
              </>
            )}
          </div>
        </section>

        <section className="card">
          <h2>Canjear cupón por código</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const invalid = validateCouponCode(code);
              if (invalid) {
                setStatus({ ok: false, msg: invalid });
                return;
              }
              redeemCode(code);
            }}
          >
            <label className="lbl" htmlFor="inpManualCoupon">Código del cupón</label>
            <div className="row-gap wrap">
              <InputBox>
                <input
                  id="inpManualCoupon"
                  type="text"
                  autoCapitalize="characters"
                  autoComplete="off"
                  placeholder="Ej. WIN-1A2B3C4D"
                  value={code}
                  onChange={(e) => {
                    setCode(sanitizeCouponCode(e.target.value));
                    setStatus(null);
                  }}
                />
              </InputBox>
              <button type="submit" className="btn b-ok btn-auto btn-min" disabled={!!busy}>Canjear</button>
            </div>
          </form>

          {status && <Alert kind={status.ok ? "ok" : "bad"} role="status">{status.msg}</Alert>}

          {coupons.saved.length > 0 ? (
            <div className="section-split">
              <div className="lbl">Cupones emitidos en esta sesión</div>
              {coupons.saved.map((cp) => (
                <div className="coupon-box" key={cp.codigo}>
                  <div className="min0">
                    <b>{cp.descripcion}</b>
                    <div className="hint">
                      {cp.cliente} · <span className="coupon-code coupon-sm">{cp.codigo}</span>
                    </div>
                  </div>
                  {cp.canjeado ? (
                    <Badge cls="ok">Canjeado</Badge>
                  ) : (
                    <button
                      type="button"
                      className="btn b-ok btn-sm"
                      disabled={busy === cp.codigo}
                      onClick={() => redeemCode(cp.codigo)}
                    >
                      Canjear
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="hint mt-14">
              Los cupones ganados durante tus cobros aparecerán aquí si decides guardarlos para después.
            </div>
          )}
        </section>
      </div>
    </>
  );
}
