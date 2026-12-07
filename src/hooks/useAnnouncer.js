import { useCallback, useEffect, useRef, useState } from "react";

// Mensajes para lectores de pantalla (role="status"). Se limpia y reasigna para que
// repetir el mismo texto vuelva a anunciarse.
export function useAnnouncer() {
  const [message, setMessage] = useState("");
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const announce = useCallback((text) => {
    clearTimeout(timer.current);
    setMessage("");
    timer.current = setTimeout(() => setMessage(text), 30);
  }, []);

  return { message, announce };
}
