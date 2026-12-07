import { useCallback, useMemo, useState } from "react";
import { createApiFetch, normalizeBaseUrl } from "../api/client";
import {
  DEFAULT_LOCAL_URL,
  STORAGE_KEY_BASE_URL,
  detectInitialBaseUrl,
  safeStorageSet,
} from "../config/params";

// URL base activa + borrador del input. `refreshKey` cambia cada vez que se pulsa
// "Conectar / Refrescar" para que los demás hooks vuelvan a cargar sus datos.
export function useConnection() {
  const [baseUrl, setBaseUrl] = useState(() =>
    normalizeBaseUrl(detectInitialBaseUrl(), DEFAULT_LOCAL_URL),
  );
  const [draft, setDraft] = useState(baseUrl);
  const [refreshKey, setRefreshKey] = useState(0);

  const apiFetch = useMemo(() => createApiFetch(baseUrl), [baseUrl]);

  const apply = useCallback(() => {
    const next = normalizeBaseUrl(draft, DEFAULT_LOCAL_URL);
    safeStorageSet(STORAGE_KEY_BASE_URL, next);
    setBaseUrl(next);
    setDraft(next);
    setRefreshKey((k) => k + 1);
  }, [draft]);

  const reset = useCallback(() => {
    safeStorageSet(STORAGE_KEY_BASE_URL, null);
    const next = normalizeBaseUrl(detectInitialBaseUrl(), DEFAULT_LOCAL_URL);
    setBaseUrl(next);
    setDraft(next);
    setRefreshKey((k) => k + 1);
  }, []);

  return { baseUrl, draft, setDraft, apply, reset, refreshKey, apiFetch };
}
