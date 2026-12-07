import { useCallback, useEffect, useState } from "react";

// Estado del servidor (/health: API, base de datos, modo Pey) y si el backend permite simulación.
export function useBackendInfo(api) {
  const [health, setHealth] = useState({ status: "checking" }); // checking | ok | down
  const [devAllowed, setDevAllowed] = useState(false);

  const refresh = useCallback(() => {
    let cancelled = false;
    api
      .health()
      .then((h) => !cancelled && setHealth({ status: "ok", ...h }))
      .catch(() => !cancelled && setHealth({ status: "down" }));
    api.devAvailable().then((v) => !cancelled && setDevAllowed(v));
    return () => {
      cancelled = true;
    };
  }, [api]);

  useEffect(() => {
    setHealth({ status: "checking" });
    setDevAllowed(false);
    return refresh();
  }, [refresh]);

  return { health, devAllowed, refresh };
}
