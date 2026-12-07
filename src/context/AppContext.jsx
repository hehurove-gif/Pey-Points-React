import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createApi } from "../api/client";
import { DEV_LOG_MAX } from "../config/constants";
import { storeApiBase } from "../config/params";
import { useAnnouncer } from "../hooks/useAnnouncer";
import { useBackendInfo } from "../hooks/useBackendInfo";
import { useCharge } from "../hooks/useCharge";
import { useCoupons } from "../hooks/useCoupons";
import { useNegocio } from "../hooks/useNegocio";
import { useOrders } from "../hooks/useOrders";
import { useProductos } from "../hooks/useProductos";
import { useTableroSocket } from "../hooks/useTableroSocket";
import { useToasts } from "../hooks/useToasts";
import { formatMXN } from "../utils/format";
import { couponFromWs, normalizeOrder } from "../utils/normalize";

const AppContext = createContext(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp debe usarse dentro de <AppProvider>");
  return ctx;
}

// Reúne el estado compartido que en el HTML original vivía en el objeto global `state`.
export function AppProvider({ children, apiBase, setApiBase, auth }) {
  const [tab, setTabRaw] = useState("cobrar");
  const setTab = useCallback((t) => setTabRaw(t === "lealtad" && !auth.isAdmin ? "cobrar" : t), [auth.isAdmin]);
  const [devOpen, setDevOpen] = useState(false);
  const [devLogs, setDevLogs] = useState([]);
  const [selectedRef, setSelectedRef] = useState(null);

  const pushLog = useCallback((label, payload) => {
    const body = typeof payload === "string" ? payload : JSON.stringify(payload, null, 2);
    const entry = `[${new Date().toLocaleTimeString("es-MX")}] ${label}\n${body}`;
    setDevLogs((prev) => [entry, ...prev].slice(0, DEV_LOG_MAX));
  }, []);

  const authRef = useRef(auth);
  authRef.current = auth;
  const api = useMemo(
    () =>
      createApi(apiBase, pushLog, {
        getToken: () => authRef.current.token,
        onUnauthorized: () => authRef.current.expire(),
      }),
    [apiBase, pushLog],
  );
  const toasts = useToasts();
  const announcer = useAnnouncer();
  const backend = useBackendInfo(api);
  const productos = useProductos(api);
  const negocio = useNegocio(api);
  const orders = useOrders(api);
  const coupons = useCoupons({ api, toasts });
  const charge = useCharge({
    api,
    orders,
    productos: productos.productos,
    productosError: productos.error,
    coupons,
    toasts,
    announce: announcer.announce,
  });

  // --- Mensajes del WebSocket ---
  const onSocketMessage = (msg) => {
    pushLog("WS mensaje", msg);
    if (!msg || typeof msg !== "object") return;
    const tipo = String(msg.evento || msg.type || msg.event || "").toUpperCase();
    const data = msg.data && typeof msg.data === "object" ? msg.data : msg;

    if (tipo === "PAGO_CONFIRMADO") {
      const monto = Number(data.monto_mxn) || 0;
      const cliente = data.cliente || "Cliente";
      orders.upsert({
        ...normalizeOrder(data),
        estado: data.estado || "REWARDED",
      });
      const cupon = couponFromWs(data.nuevo_cupon, data.beneficio_otorgado);
      if (cupon) coupons.add({ ...cupon, cliente, telefono: data.telefono || "" });
      const wasActive = charge.confirmPayment(data);

      announcer.announce(`Pago recibido de ${cliente} por ${formatMXN(monto)}`);
      toasts.show({
        kind: "ok",
        title: "Pago recibido",
        subtitle: `${cliente} · ${formatMXN(monto)}`,
        actionLabel: "Ver",
        onAction: () => {
          if (wasActive) {
            setTab("cobrar");
          } else {
            setTab("vivo");
            setSelectedRef(data.num_ref);
          }
        },
      });
    } else if (tipo === "COBRO_EXPIRADO" || tipo === "QR_EXPIRED" || data.estado === "EXPIRED") {
      if (charge.activeOrder && data.num_ref === charge.activeOrder.num_ref) {
        charge.markExpired("El cobro expiró en CoDi. Puedes reenviarlo sin duplicar el cargo.");
      }
      orders.load(true);
    }
  };

  const { connected } = useTableroSocket({
    apiBase,
    token: auth.token,
    onMessage: onSocketMessage,
    // Al (re)conectar se recupera lo que pudo perderse mientras el socket estaba caído.
    onOpen: () => {
      orders.load(true);
      backend.refresh();
    },
  });

  // --- Modo desarrollador (solo si el backend lo permite) ---
  const changeApiBase = useCallback((value) => {
    const clean = String(value || "").trim().replace(/\/+$/, "");
    if (!clean) return;
    storeApiBase(clean);
    setApiBase(clean);
  }, [setApiBase]);

  const simulatePayment = useCallback(
    async (numRef) => {
      if (!backend.devAllowed || !numRef) return;
      try {
        await api.simularPago(numRef);
        toasts.show({ kind: "ok", title: "Simulación enviada", subtitle: `Ref ${numRef}` });
        orders.load(true);
      } catch (err) {
        toasts.show({ kind: "bad", title: "Error al simular", subtitle: err.message });
      }
    },
    [api, backend.devAllowed, orders, toasts],
  );

  useEffect(() => {
    if (!backend.devAllowed || !auth.isAdmin) setDevOpen(false);
  }, [backend.devAllowed, auth.isAdmin]);

  const selectedOrder = orders.ordenes.find((o) => o.num_ref === selectedRef) || null;
  const selectedRefStable = useRef(selectedRef);
  selectedRefStable.current = selectedRef;

  const value = {
    api,
    apiBase,
    changeApiBase,
    auth,
    tab,
    setTab,
    connected,
    backend,
    productos,
    negocio,
    orders,
    coupons,
    charge,
    toasts,
    announcer,
    dev: { open: devOpen, setOpen: setDevOpen, logs: devLogs, simulatePayment },
    selectedOrder,
    openOrder: setSelectedRef,
    closeOrder: () => setSelectedRef(null),
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
