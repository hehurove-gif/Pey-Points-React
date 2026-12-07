import { useCallback, useEffect, useState } from "react";

// Configuración del comercio: { nombre_negocio, modo_lealtad, regla_json, activo }.
export function useNegocio(api) {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setConfig(await api.getConfig());
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    reload();
  }, [reload]);

  const save = useCallback(
    async (body) => {
      const updated = await api.putConfig(body);
      setConfig(updated);
      return updated;
    },
    [api],
  );

  return { config, loading, error, reload, save };
}
