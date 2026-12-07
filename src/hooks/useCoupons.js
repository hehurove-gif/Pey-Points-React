import { useCallback, useState } from "react";

function redeemMessage(err) {
  if (err.status === 409) return "Este cupón ya fue canjeado anteriormente.";
  if (err.status === 404) return "No encontramos un cupón con ese código.";
  return err.message;
}

// Cupones emitidos en esta sesión + canje por código (POST /api/recompensas/{codigo}/canjear).
export function useCoupons({ api, toasts }) {
  const [saved, setSaved] = useState([]);

  const add = useCallback((coupon) => {
    setSaved((prev) =>
      prev.some((c) => c.codigo === coupon.codigo)
        ? prev
        : [{ canjeado: false, cliente: "", telefono: "", ...coupon }, ...prev],
    );
  }, []);

  // Devuelve { ok, message }. Quien llama decide cómo mostrarlo.
  const redeem = useCallback(
    async (codigo) => {
      try {
        await api.canjear(codigo);
        setSaved((prev) => prev.map((c) => (c.codigo === codigo ? { ...c, canjeado: true } : c)));
        toasts.show({ kind: "ok", title: "Cupón canjeado", subtitle: `Código ${codigo}` });
        return { ok: true, message: `Cupón ${codigo} canjeado correctamente.` };
      } catch (err) {
        return { ok: false, message: redeemMessage(err) };
      }
    },
    [api, toasts],
  );

  return { saved, add, redeem };
}
