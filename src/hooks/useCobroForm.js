import { useCallback, useEffect, useState } from "react";
import { DEFAULT_COBRO } from "../config/params";

// Estado del formulario de cobro + selección de producto del catálogo.
export function useCobroForm(catalogo) {
  const [form, setForm] = useState(DEFAULT_COBRO);
  const [prodIdx, setProdIdx] = useState("");

  const selectProduct = useCallback(
    (idx) => {
      setProdIdx(String(idx));
      const prod = catalogo[Number(idx)];
      if (prod) {
        setForm((f) => ({ ...f, monto: prod.precio_mxn.toFixed(2), concepto: prod.nombre }));
      }
    },
    [catalogo],
  );

  // Al cargar el catálogo se preselecciona el segundo producto (igual que la consola original).
  useEffect(() => {
    if (catalogo.length) selectProduct(catalogo.length > 1 ? 1 : 0);
  }, [catalogo, selectProduct]);

  const setField = useCallback((name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
  }, []);

  const setCliente = useCallback((telefono, nombre) => {
    setForm((f) => ({ ...f, telefono, nombre }));
  }, []);

  return { form, prodIdx, selectProduct, setField, setCliente };
}
