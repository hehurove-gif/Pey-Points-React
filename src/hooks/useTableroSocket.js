import { useCallback, useEffect, useRef, useState } from "react";
import { buildWsUrl } from "../api/client";

// Conexión a /ws/tablero. Se reconecta cuando cambia la URL o se pulsa "Refrescar".
// `onEvent(parsed)` recibe cada mensaje JSON; `onRaw(text)` los que no son JSON.
export function useTableroSocket({ baseUrl, refreshKey, onEvent, onRaw, onWarn }) {
  const [state, setState] = useState("connecting"); // connecting | open | error | closed
  const [url, setUrl] = useState("");
  const wsRef = useRef(null);

  // Siempre se llama a la versión más reciente de los callbacks sin reabrir el socket.
  const handlers = useRef({ onEvent, onRaw, onWarn });
  useEffect(() => {
    handlers.current = { onEvent, onRaw, onWarn };
  });

  useEffect(() => {
    const wsUrl = buildWsUrl(baseUrl);
    setUrl(wsUrl);
    setState("connecting");

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => setState("open");
    ws.onmessage = (ev) => {
      let parsed;
      try {
        parsed = JSON.parse(ev.data);
      } catch {
        handlers.current.onRaw?.(ev.data);
        return;
      }
      handlers.current.onEvent?.(parsed);
    };
    ws.onerror = () => setState("error");
    ws.onclose = () => setState("closed");

    return () => {
      ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
      ws.close();
      if (wsRef.current === ws) wsRef.current = null;
    };
  }, [baseUrl, refreshKey]);

  const sendPing = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      handlers.current.onWarn?.("WebSocket no está conectado. Pulsa 'Conectar / Refrescar'.");
      return false;
    }
    ws.send("ping");
    return true;
  }, []);

  return { state, url, sendPing };
}
