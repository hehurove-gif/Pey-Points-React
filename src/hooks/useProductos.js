import { useCallback, useEffect, useState } from "react";

export function useProductos(api) {
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await api.productos();
      setProductos(
        (Array.isArray(list) ? list : []).map((p, idx) => {
          // El catálogo del servidor lo llama "Test Token CoDi": no es lenguaje de mostrador.
          const nombre = p.id === "prod-test-token" ? "Cobro de prueba" : p.nombre || `Producto ${idx + 1}`;
          return {
            id: p.id != null ? String(p.id) : String(idx),
            nombre,
            precio_mxn: Number(p.precio_mxn) || 0,
            concepto: nombre,
          };
        }),
      );
    } catch {
      setError('No pudimos cargar el catálogo. Puedes reintentar o usar "Otro monto".');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { productos, loading, error, reload };
}
