import { useState } from "react";
import { useApp } from "../context/AppContext";
import { LoyaltyCard } from "../components/LoyaltyCard";
import { PageHeader } from "../components/PageHeader";
import { Alert, Badge, InputBox } from "../components/Ui";
import { formatPhone } from "../utils/format";
import { sanitizePhone, validatePhoneLength } from "../utils/input";
import { normalizeExpediente } from "../utils/normalize";

// Vista del cliente final: solo consulta. No cobra, no canjea y no cambia reglas.
export function MiTarjetaScreen() {
  const { api, negocio } = useApp();
  const [phone, setPhone] = useState("");
  const [client, setClient] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const search = async (e) => {
    e.preventDefault();
    const invalid = validatePhoneLength(phone);
    if (invalid) return setError(invalid);
    setLoading(true);
    setError("");
    try {
      setClient(normalizeExpediente(await api.cliente(phone)));
    } catch (err) {
      setClient(null);
      setError(err.status === 404 ? "Aún no tienes tarjeta. Se crea con tu primer pago con CoDi." : "No pudimos consultar tu tarjeta. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const active = client?.cupones.filter((c) => !c.canjeado) ?? [];
  return (
    <>
      <PageHeader title="Mi tarjeta de lealtad" sub={negocio.config?.nombre_negocio || "PeyPoints"} />
      <section className="card">
        <form onSubmit={search}>
          <label className="lbl" htmlFor="inpMiTel">Tu celular (10 dígitos)</label>
          <div className="row-gap wrap">
            <InputBox>
              <input id="inpMiTel" type="tel" inputMode="numeric" autoComplete="tel" placeholder="722 123 4567"
                value={formatPhone(phone)} onChange={(e) => { setPhone(sanitizePhone(e.target.value)); setError(""); }} />
            </InputBox>
            <button type="submit" className="btn b-brand btn-auto btn-min" disabled={loading}>
              {loading ? "Buscando…" : "Ver mi tarjeta"}
            </button>
          </div>
        </form>
        {error && <Alert kind="wait" role="alert">{error}</Alert>}
        {client && (
          <>
            <LoyaltyCard client={client} />
            <div className="mt-14">
              <div className="lbl">Mis cupones</div>
              {active.length === 0 ? (
                <div className="hint">Todavía no tienes cupones. Sigue acumulando con cada pago.</div>
              ) : (
                active.map((cp) => (
                  <div className="coupon-box" key={cp.codigo}>
                    <div className="min0"><b>{cp.descripcion}</b></div>
                    <span className="coupon-code coupon-sm">{cp.codigo}</span>
                  </div>
                ))
              )}
              {active.length > 0 && <div className="hint mt-8">Muestra el código en caja para canjearlo.</div>}
            </div>
            <div className="hint mt-8"><Badge cls="neu">Solo consulta</Badge></div>
          </>
        )}
      </section>
    </>
  );
}
