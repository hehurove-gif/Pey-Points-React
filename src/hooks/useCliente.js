import { useCallback, useEffect, useRef, useState } from "react";
import { endpoints } from "../api/client";
import { DEFAULT_EXPEDIENTE_TEL } from "../config/params";

// Expediente de lealtad del cliente + canje de cupones.
export function useCliente({ apiFetch, refreshKey, log }) {
  const [tel, setTel] = useState(DEFAULT_EXPEDIENTE_TEL);
  const [cliente, setCliente] = useState(null);
  const [error, setError] = useState(null);

  const telRef = useRef(tel);
  useEffect(() => {
    telRef.current = tel;
  });

  // `telOverride` evita leer un estado que aún no se actualizó (p. ej. al llegar un pago por WS).
  const load = useCallback(
    async (telOverride) => {
      const target = (telOverride ?? telRef.current).trim();
      if (!target) return;
      try {
        const data = await apiFetch(endpoints.cliente(target));
        setCliente(data);
        setError(null);
      } catch (err) {
        setCliente(null);
        setError(err.message);
      }
    },
    [apiFetch],
  );

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const canjear = useCallback(
    async (codigo) => {
      try {
        const res = await apiFetch(endpoints.canjear(codigo), { method: "POST" });
        log("CUPÓN CANJEADO", res, true);
        await load();
      } catch (err) {
        log("ERROR CANJE", err.message);
      }
    },
    [apiFetch, log, load],
  );

  const consultar = useCallback(
    (nuevoTel) => {
      setTel(nuevoTel);
      return load(nuevoTel);
    },
    [load],
  );

  return { tel, setTel, cliente, error, load, canjear, consultar };
}
