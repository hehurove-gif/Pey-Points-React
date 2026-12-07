import { useCallback, useEffect, useRef, useState } from "react";
import { ORDERS_LIMIT } from "../config/constants";
import { normalizeOrder } from "../utils/normalize";

// Órdenes recientes (GET /api/ordenes) + inserción en vivo desde el WebSocket.
export function useOrders(api) {
  const [ordenes, setOrdenes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newRefs, setNewRefs] = useState(() => new Set());
  const latest = useRef([]);

  useEffect(() => {
    latest.current = ordenes;
  }, [ordenes]);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError("");
      }
      try {
        const list = await api.ordenes(ORDERS_LIMIT);
        setOrdenes((Array.isArray(list) ? list : []).map(normalizeOrder));
      } catch {
        if (!silent) setError("No pudimos obtener el listado de cobros.");
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    load(false);
  }, [load]);

  // Inserta o actualiza una orden sin pisar campos con valores vacíos
  // (el evento del WS no trae `canal`, por ejemplo).
  const upsert = useCallback((order) => {
    const clean = Object.fromEntries(
      Object.entries(order).filter(([, v]) => v !== "" && v != null),
    );
    const isNew = !latest.current.some((o) => o.num_ref === clean.num_ref);
    setOrdenes((prev) => {
      const i = prev.findIndex((o) => o.num_ref === clean.num_ref);
      if (i < 0) return [{ canal: "", concepto: "", ...clean }, ...prev];
      const next = [...prev];
      next[i] = { ...next[i], ...clean };
      return next;
    });
    if (isNew) {
      setNewRefs((prev) => new Set(prev).add(clean.num_ref));
      setTimeout(() => {
        setNewRefs((prev) => {
          const next = new Set(prev);
          next.delete(clean.num_ref);
          return next;
        });
      }, 260);
    }
  }, []);

  return { ordenes, loading, error, newRefs, load, upsert };
}
