import { useEffect, useState } from "react";
import { endpoints } from "../api/client";

export function useCatalogo(apiFetch, refreshKey, onError) {
  const [catalogo, setCatalogo] = useState([]);

  useEffect(() => {
    let cancelled = false;
    apiFetch(endpoints.productos())
      .then((data) => {
        if (!cancelled) setCatalogo(data);
      })
      .catch((err) => {
        if (!cancelled) onError?.("ERROR CATÁLOGO", err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [apiFetch, refreshKey, onError]);

  return catalogo;
}
