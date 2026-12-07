import { useEffect, useState } from "react";

// Segundos restantes hasta `endsAt` (timestamp ms). Se calcula contra el reloj, no restando 1
// por tick, para que no se desfase si la pestaña se pausa.
export function useCountdown(endsAt) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!endsAt) return undefined;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  return endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
}
