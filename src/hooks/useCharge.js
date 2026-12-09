import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_EXPIRY_SECONDS, PHONE_DIGITS } from "../config/constants";
import { calcSavings, formatMXN, formatPhone } from "../utils/format";
import {
  parseAmount,
  sanitizeAmount,
  sanitizeConcept,
  sanitizeName,
  sanitizePhone,
  validateAmount,
  validateConcept,
  validateName,
  validatePhone,
} from "../utils/input";
import { couponFromWs, mapBackendState, normalizeExpediente } from "../utils/normalize";

const EMPTY_LOOKUP = { phone: "", loading: false, client: null, notFound: false };

const INITIAL = {
  phase: "form", // form | waiting | success | expired
  selectedProductId: null,
  customMode: false,
  monto: "",
  concepto: "",
  telefono: "",
  nombre: "",
  canal: "PN",
  formError: "",
  submitting: false,
  lookup: EMPTY_LOOKUP,
  activeOrder: null,
  endsAt: null,
  latePaymentWarning: "",
  blurring: false,
  exiting: false,
  coupon: { state: null, msg: "" }, // state: null | redeeming | redeemed | saved | error
};

const LATE_WARNING =
  "El banco confirmó este pago después de haber expirado el cobro. Revisa en tu banco que no se haya cobrado dos veces.";

// Flujo completo de "Cobrar": formulario -> espera real -> éxito / expirado.
export function useCharge({ api, orders, productos, productosError, coupons, toasts, announce }) {
  const [s, setS] = useState(INITIAL);
  const sRef = useRef(s);
  sRef.current = s;
  const patch = useCallback(
    (p) => setS((prev) => ({ ...prev, ...(typeof p === "function" ? p(prev) : p) })),
    [],
  );

  // --- Campos (todos se sanitizan al escribir) ---
  const selectProduct = useCallback(
    (prod) =>
      patch({
        selectedProductId: prod.id,
        customMode: false,
        monto: sanitizeAmount(String(prod.precio_mxn)),
        concepto: sanitizeConcept(prod.concepto || prod.nombre),
        formError: "",
      }),
    [patch],
  );
  const enableCustom = useCallback(
    () => patch({ customMode: true, selectedProductId: null, formError: "" }),
    [patch],
  );
  const setMonto = useCallback((raw) => patch({ monto: sanitizeAmount(raw), formError: "" }), [patch]);
  const setConcepto = useCallback((raw) => patch({ concepto: sanitizeConcept(raw), formError: "" }), [patch]);
  const setTelefono = useCallback((raw) => patch({ telefono: sanitizePhone(raw), formError: "" }), [patch]);
  const setNombre = useCallback((raw) => patch({ nombre: sanitizeName(raw), formError: "" }), [patch]);
  const setCanal = useCallback((canal) => patch({ canal }), [patch]);

  // Producto inicial (65 si existe) o "Otro monto" si el catálogo no cargó.
  useEffect(() => {
    const cur = sRef.current;
    if (cur.selectedProductId || cur.customMode) return;
    if (productos.length) {
      selectProduct(productos.find((p) => p.precio_mxn === 65) || productos[0]);
    } else if (productosError) {
      patch({ customMode: true });
    }
  }, [productos, productosError, selectProduct, patch]);

  // --- Detección de cliente existente / nuevo al completar 10 dígitos ---
  useEffect(() => {
    const tel = s.telefono;
    if (tel.length !== PHONE_DIGITS) {
      setS((p) => (p.lookup === EMPTY_LOOKUP ? p : { ...p, lookup: EMPTY_LOOKUP }));
      return undefined;
    }
    let cancelled = false;
    setS((p) => ({ ...p, lookup: { phone: tel, loading: true, client: null, notFound: false } }));
    api
      .cliente(tel)
      .then((c) => {
        if (!cancelled)
          setS((p) => ({ ...p, lookup: { phone: tel, loading: false, client: normalizeExpediente(c), notFound: false } }));
      })
      .catch((err) => {
        if (!cancelled)
          setS((p) => ({ ...p, lookup: { phone: tel, loading: false, client: null, notFound: err.status === 404 } }));
      });
    return () => {
      cancelled = true;
    };
  }, [s.telefono, api]);

  const refreshLookup = useCallback(
    (tel) => {
      api
        .cliente(tel)
        .then((c) =>
          setS((p) =>
            p.lookup.phone === tel
              ? { ...p, lookup: { ...p.lookup, client: normalizeExpediente(c), notFound: false } }
              : p,
          ),
        )
        .catch(() => {});
    },
    [api],
  );

  // --- Estados de la orden activa ---
  const markExpired = useCallback(
    (msg) => {
      patch((p) => ({
        phase: "expired",
        endsAt: null,
        activeOrder: p.activeOrder ? { ...p.activeOrder, estado: "EXPIRED", expiredMsg: msg } : null,
      }));
      announce(msg || "Cobro expirado");
    },
    [patch, announce],
  );

  // Pago confirmado (WebSocket o reconciliación). Devuelve true si era la orden activa.
  const confirmPayment = useCallback(
    (payload) => {
      const cur = sRef.current;
      const ao = cur.activeOrder;
      if (!ao || ao.num_ref !== payload.num_ref) return false;
      // Ya confirmado: el listado de órdenes (sin beneficio ni cupón) no debe pisar lo que mandó el WS.
      if (ao.paidAt && !payload.beneficio_otorgado) return true;

      const cupon = couponFromWs(payload.nuevo_cupon, payload.beneficio_otorgado);
      patch({
        activeOrder: {
          ...ao,
          estado: payload.estado || "REWARDED",
          monto_mxn: Number(payload.monto_mxn) || ao.monto_mxn,
          cliente: payload.cliente || ao.cliente,
          beneficio_otorgado: payload.beneficio_otorgado || "",
          ahorro_comision_mxn:
            payload.ahorro_comision_mxn != null ? Number(payload.ahorro_comision_mxn) : ao.ahorro_comision_mxn,
          paidAt: payload.timestamp || new Date().toISOString(),
          cupon,
        },
        latePaymentWarning: cur.phase === "expired" ? LATE_WARNING : "",
        endsAt: null,
        coupon: { state: null, msg: "" },
        blurring: true, // crossfade 200 ms con blur(2px) antes de mostrar el éxito
      });
      setTimeout(() => patch({ phase: "success", blurring: false }), 130);

      refreshLookup(ao.telefono);
      if (cupon) {
        // El WS solo manda el código; la descripción real está en el expediente.
        api
          .cliente(ao.telefono)
          .then((c) => {
            const found = normalizeExpediente(c).cupones.find((x) => x.codigo === cupon.codigo);
            if (found)
              patch((p) =>
                p.activeOrder?.num_ref === ao.num_ref && p.activeOrder.cupon
                  ? { activeOrder: { ...p.activeOrder, cupon: { ...p.activeOrder.cupon, descripcion: found.descripcion } } }
                  : p,
              );
          })
          .catch(() => {});
      }
      return true;
    },
    [api, patch, refreshLookup],
  );

  // Si el WS se cayó, el listado de órdenes reconcilia el estado de la orden activa.
  useEffect(() => {
    const cur = sRef.current;
    const ao = cur.activeOrder;
    if (!ao || (cur.phase !== "waiting" && cur.phase !== "expired")) return;
    const match = orders.ordenes.find((o) => o.num_ref === ao.num_ref);
    if (!match) return;
    const st = mapBackendState(match.estado);
    if (st.key === "APPROVED") {
      confirmPayment({
        num_ref: match.num_ref,
        monto_mxn: match.monto_mxn,
        cliente: match.cliente_nombre,
        estado: match.estado,
      });
    } else if (st.key === "EXPIRED" && cur.phase === "waiting") {
      markExpired("El cobro expiró.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders.ordenes]);

  // --- Envío del cobro ---
  const submit = useCallback(async () => {
    const cur = sRef.current;
    if (cur.submitting) return;
    const error =
      validateAmount(cur.monto) ||
      validateConcept(cur.concepto) ||
      validatePhone(cur.telefono) ||
      (cur.lookup.notFound ? validateName(cur.nombre) : "");
    if (error) {
      patch({ formError: error });
      return;
    }
    const isNew = cur.lookup.notFound;
    const nombreIngresado = isNew ? cur.nombre.trim() : "";
    const payload = {
      telefono: cur.telefono,
      monto_mxn: Math.round(parseAmount(cur.monto) * 100) / 100,
      concepto: cur.concepto.trim(),
      canal: cur.canal,
      nombre_cliente: nombreIngresado || null,
    };
    patch({ formError: "", submitting: true });
    try {
      const order = await api.cobrar(payload);
      patch({
        phase: "waiting",
        submitting: false,
        latePaymentWarning: "",
        coupon: { state: null, msg: "" },
        endsAt: Date.now() + DEFAULT_EXPIRY_SECONDS * 1000,
        activeOrder: {
          num_ref: order.num_ref,
          pey_transaction_id: order.pey_transaction_id || "",
          estado: order.estado || "PENDING",
          canal: order.canal || cur.canal,
          qrData: order.qr_data || null,
          monto_mxn: payload.monto_mxn,
          telefono: cur.telefono,
          concepto: payload.concepto,
          cliente: cur.lookup.client?.nombre || nombreIngresado || formatPhone(cur.telefono),
          ahorro_comision_mxn: calcSavings(payload.monto_mxn),
          sentAt: new Date().toISOString(),
        },
      });
      announce(`Cobro enviado por ${formatMXN(payload.monto_mxn)}. Esperando aprobación en su banco.`);
      orders.load(true);
    } catch (err) {
      // 4xx = el backend rechazó antes de crear la orden. Sin respuesta = no sabemos si se creó.
      const rejected = err.status >= 400 && err.status < 500;
      const msg = rejected
        ? `No pudimos enviar el cobro (${err.message}). No se creó ningún cobro; revisa los datos e intenta de nuevo.`
        : `No pudimos confirmar el envío (${err.message}). Revisa "Pagos en vivo" antes de reintentar para no duplicar el cobro.`;
      patch({ formError: msg, submitting: false });
      announce(msg);
    }
  }, [api, orders, patch, announce]);

  // La cuenta regresiva llegó a 0: el backend no expira solo, hay que sincronizarlo
  // (si no, "Reenviar" respondería 409 porque la orden seguiría PENDING).
  const expireByTimeout = useCallback(async () => {
    const ao = sRef.current.activeOrder;
    if (!ao) return;
    try {
      await api.expirar(ao.num_ref);
      markExpired("El tiempo de aprobación terminó. Puedes reenviar el cobro.");
    } catch (err) {
      if (err.status === 409) {
        patch({ endsAt: null }); // ya no estaba pendiente (¿pagada?): que decida el listado
      } else {
        markExpired("El tiempo de aprobación terminó. Puedes reenviar el cobro.");
      }
    }
    orders.load(true);
  }, [api, orders, markExpired, patch]);

  // Evita que un doble clic mande dos veces cancelar o reenviar.
  const inFlight = useRef(false);

  const cancel = useCallback(async () => {
    const ao = sRef.current.activeOrder;
    if (!ao || inFlight.current) return;
    inFlight.current = true;
    try {
      await api.expirar(ao.num_ref);
      markExpired("Cobro cancelado en caja (estado Expirada).");
      orders.load(true);
    } catch (err) {
      toasts.show({ kind: "bad", title: "No se pudo cancelar", subtitle: err.message });
    } finally {
      inFlight.current = false;
    }
  }, [api, orders, markExpired, toasts]);

  const resend = useCallback(async () => {
    const ao = sRef.current.activeOrder;
    if (!ao || inFlight.current) return;
    inFlight.current = true;
    try {
      const res = await api.reenviar(ao.num_ref);
      patch((p) => ({
        phase: "waiting",
        latePaymentWarning: "",
        endsAt: Date.now() + DEFAULT_EXPIRY_SECONDS * 1000,
        activeOrder: { ...p.activeOrder, estado: "PENDING", expiredMsg: "", qrData: res.qr_data || p.activeOrder.qrData },
      }));
      toasts.show({ kind: "ok", title: "Cobro reenviado", subtitle: `Referencia ${ao.num_ref}` });
      orders.load(true);
    } catch (err) {
      toasts.show({ kind: "bad", title: "No se pudo reenviar", subtitle: err.message });
    } finally {
      inFlight.current = false;
    }
  }, [api, orders, patch, toasts]);

  const reset = useCallback(() => {
    const paid = sRef.current.phase === "success";
    const done = () =>
      patch((p) => ({
        // Cobro pagado: el siguiente es de otra persona. Si expiró, se conservan los datos.
        ...(paid && { telefono: "", nombre: "", lookup: EMPTY_LOOKUP }),
        ...(paid && p.customMode && { monto: "", concepto: "" }),
        formError: "",
        phase: "form",
        activeOrder: null,
        endsAt: null,
        latePaymentWarning: "",
        exiting: false,
        coupon: { state: null, msg: "" },
      }));
    if (paid) {
      patch({ exiting: true }); // salida simultánea y más corta que la entrada
      setTimeout(done, 145);
    } else {
      done();
    }
  }, [patch]);

  // --- Cupón ganado en la pantalla de éxito ---
  const redeemActive = useCallback(async () => {
    const cupon = sRef.current.activeOrder?.cupon;
    if (!cupon) return;
    patch({ coupon: { state: "redeeming", msg: "" } });
    const res = await coupons.redeem(cupon.codigo);
    patch({
      coupon: res.ok
        ? { state: "redeemed", msg: "Cupón canjeado y entregado al cliente." }
        : { state: "error", msg: res.message },
    });
    refreshLookup(sRef.current.activeOrder?.telefono);
  }, [coupons, patch, refreshLookup]);

  const saveActiveCoupon = useCallback(() => {
    const ao = sRef.current.activeOrder;
    if (!ao?.cupon) return;
    coupons.add({ ...ao.cupon, cliente: ao.cliente, telefono: ao.telefono });
    patch({
      coupon: { state: "saved", msg: "Cupón guardado. El cliente podrá canjearlo después con su código." },
    });
  }, [coupons, patch]);

  const amountNum = parseAmount(s.monto);
  const amountError = s.monto === "" ? "" : validateAmount(s.monto);

  return {
    ...s,
    amountNum,
    amountValid: !validateAmount(s.monto),
    amountError,
    selectProduct,
    enableCustom,
    setMonto,
    setConcepto,
    setTelefono,
    setNombre,
    setCanal,
    submit,
    cancel,
    resend,
    reset,
    expireByTimeout,
    confirmPayment,
    markExpired,
    redeemActive,
    saveActiveCoupon,
  };
}
