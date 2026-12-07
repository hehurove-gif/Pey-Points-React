import { useEffect, useState } from "react";
import { endpoints } from "../api/client";

const CHECKING = { ok: null, label: "API: verificando..." };

export function useHealth(apiFetch, refreshKey, onError) {
  const [health, setHealth] = useState(CHECKING);

  useEffect(() => {
    let cancelled = false;
    setHealth(CHECKING);
    apiFetch(endpoints.health())
      .then((h) => {
        if (!cancelled) setHealth({ ok: true, label: `API OK · pey_mode=${h.pey_mode}` });
      })
      .catch((err) => {
        if (cancelled) return;
        setHealth({ ok: false, label: "API sin conexión" });
        onError?.("ERROR API", err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [apiFetch, refreshKey, onError]);

  return health;
}
