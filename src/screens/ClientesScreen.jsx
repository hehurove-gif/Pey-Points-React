import { useState } from "react";
import { useApp } from "../context/AppContext";
import { PageHeader } from "../components/PageHeader";
import { Alert, Avatar, Badge, InputBox, Stamps } from "../components/Ui";
import { formatMXNShort, formatNumber, formatPhone, pluralWord } from "../utils/format";
import { sanitizeCouponCode, sanitizePhone, validatePhone } from "../utils/input";
import { normalizeExpediente, ordersToClients } from "../utils/normalize";

function Expediente({ c, onRedeem, busyCode }) {
  const modo = c.modo;
  const goal = c.visitas_meta || 5;
  const active = c.cupones.filter((x) => !x.canjeado);
  return (
    <div className="client-detail">
      <div className="row-between top">
        <div className="row-gap top min0">
          <Avatar name={c.nombre} phone={c.telefono} />
          <div className="min0">
            <b className="client-name">{c.nombre || formatPhone(c.telefono)}</b>
            <div className="hint">{formatPhone(c.telefono)}</div>
          </div>
        </div>
        <Badge cls="neu">{c.nivel_vip || "Estándar"}</Badge>
      </div>

      <div className="stat-grid">
        <div className="card card-soft stat">
          <div className="lbl">Visitas</div>
          <b>{pluralWord(c.visitas, "visita", "visitas")}</b>
        </div>
        <div className="card card-soft stat">
          <div className="lbl">Puntos</div>
          <b>{formatNumber(c.puntos_saldo)}</b>
        </div>
        <div className="card card-soft stat">
          <div className="lbl">Gasto total</div>
          <b>{formatMXNShort(c.gasto)}</b>
        </div>
      </div>

      {(modo === "VISITS" || !modo) && (
        <div>
          <div className="lbl">Progreso de visitas</div>
          <Stamps current={c.visitas % goal} goal={goal} />
        </div>
      )}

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
    </div>
  );
}

export function ClientesScreen() {
  const { api, orders, coupons } = useApp();
  const [phone, setPhone] = useState("");
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState(null); // {ok, msg}
  const [busy, setBusy] = useState("");

  const search = async (tel) => {
    const err = validatePhone(tel);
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

  const redeemCode = async (codigo) => {
    setBusy(codigo);
    const res = await coupons.redeem(codigo);
    setStatus({ ok: res.ok, msg: res.message });
    setBusy("");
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
                  onChange={(e) => setPhone(sanitizePhone(e.target.value))}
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
              if (!code.trim()) {
                setStatus({ ok: false, msg: "Escribe el código del cupón." });
                return;
              }
              redeemCode(code.trim());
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
                  onChange={(e) => setCode(sanitizeCouponCode(e.target.value))}
                />
              </InputBox>
              <button type="submit" className="btn b-ok btn-auto btn-min">Canjear</button>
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
