import { useCallback } from "react";
import { endpoints } from "../api/client";

// Acciones sobre una orden: simular pago (solo dev), expirar y reenviar.
export function useOrdenActions({ apiFetch, log, reloadOrdenes, reloadCliente }) {
  const simularPago = useCallback(
    async (numRef) => {
      try {
        const res = await apiFetch(endpoints.simularPago(numRef), { method: "POST" });
        log("SIMULADOR WEBHOOK FIRMADO", {
          num_ref: res.num_ref,
          signature: res.webhook_signature,
          ack: res.ack,
        });
        await reloadOrdenes();
        await reloadCliente();
      } catch (err) {
        log("ERROR SIMULACIÓN", err.message);
      }
    },
    [apiFetch, log, reloadOrdenes, reloadCliente],
  );

  const expirar = useCallback(
    async (numRef) => {
      try {
        await apiFetch(endpoints.expirar(numRef), { method: "POST" });
        await reloadOrdenes();
      } catch (err) {
        log("ERROR EXPIRAR", err.message);
      }
    },
    [apiFetch, log, reloadOrdenes],
  );

  const reenviar = useCallback(
    async (numRef) => {
      try {
        const res = await apiFetch(endpoints.reenviar(numRef), { method: "POST" });
        log("ORDEN REEMITIDA", res);
        await reloadOrdenes();
      } catch (err) {
        log("ERROR REENVIAR", err.message);
      }
    },
    [apiFetch, log, reloadOrdenes],
  );

  return { simularPago, expirar, reenviar };
}
