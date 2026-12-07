import { useCallback, useState } from "react";
import { endpoints } from "../api/client";

// POST /api/ordenes/cobrar. Guarda la última orden de la sesión para "Simular pago de última orden".
export function useCrearCobro({ apiFetch, reloadOrdenes }) {
  const [ultimaRef, setUltimaRef] = useState(null);
  const [resultado, setResultado] = useState(null); // { orden } | { error } | null
  const [enviando, setEnviando] = useState(false);

  const crear = useCallback(
    async (form) => {
      const payload = {
        telefono: form.telefono.trim(),
        nombre_cliente: form.nombre.trim() || null,
        monto_mxn: Number(form.monto),
        canal: form.canal,
        concepto: form.concepto.trim(),
      };
      setEnviando(true);
      try {
        const orden = await apiFetch(endpoints.cobrar(), {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setUltimaRef(orden.num_ref);
        setResultado({ orden });
        await reloadOrdenes();
      } catch (err) {
        setResultado({ error: err.message });
      } finally {
        setEnviando(false);
      }
    },
    [apiFetch, reloadOrdenes],
  );

  return { ultimaRef, resultado, enviando, crear };
}
