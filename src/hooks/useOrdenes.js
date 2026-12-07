import { useCallback, useEffect, useState } from "react";
import { endpoints } from "../api/client";
import { ORDENES_LIMIT } from "../config/params";

// Lista de órdenes recientes. `reload` se llama también al llegar PAGO_CONFIRMADO por WS.
export function useOrdenes(apiFetch, refreshKey) {
  const [ordenes, setOrdenes] = useState(null); // null = cargando
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    try {
      const data = await apiFetch(endpoints.ordenes(ORDENES_LIMIT));
      setOrdenes(data);
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  }, [apiFetch]);

  useEffect(() => {
    reload();
  }, [reload, refreshKey]);

  return { ordenes, error, reload };
}
