import { useCallback, useEffect, useState } from "react";
import { endpoints } from "../api/client";
import { PRESETS } from "../config/params";

// Configuración del motor de lealtad (GET/PUT /api/negocio/config).
export function useConfigNegocio({ apiFetch, refreshKey, onSaved }) {
  const [modo, setModo] = useState("VISITS");
  const [activo, setActivo] = useState("true");
  const [reglaText, setReglaText] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    let cancelled = false;
    apiFetch(endpoints.negocioConfig())
      .then((cfg) => {
        if (cancelled) return;
        setModo(cfg.modo_lealtad);
        setActivo(String(cfg.activo));
        setReglaText(JSON.stringify(cfg.regla_json));
        setStatus(`Comercio activo: ${cfg.nombre_negocio}`);
      })
      .catch((err) => {
        if (!cancelled) setStatus(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [apiFetch, refreshKey]);

  const aplicarPreset = useCallback((nuevoModo) => {
    setModo(nuevoModo);
    setReglaText(JSON.stringify(PRESETS[nuevoModo]));
  }, []);

  const guardar = useCallback(async () => {
    try {
      const regla = JSON.parse(reglaText);
      const res = await apiFetch(endpoints.negocioConfig(), {
        method: "PUT",
        body: JSON.stringify({ modo_lealtad: modo, activo: activo === "true", regla_json: regla }),
      });
      setStatus(`Guardado: modo ${res.modo_lealtad} (activo=${res.activo})`);
      await onSaved?.();
    } catch (err) {
      setStatus(`Error: ${err.message}`);
    }
  }, [apiFetch, modo, activo, reglaText, onSaved]);

  return { modo, setModo, activo, setActivo, reglaText, setReglaText, status, aplicarPreset, guardar };
}
