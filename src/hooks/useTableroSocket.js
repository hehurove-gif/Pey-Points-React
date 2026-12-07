import { useEffect, useRef, useState } from "react";
import { buildWsUrl } from "../api/client";
import { WS_RECONNECT_MS } from "../config/constants";

// Conexión a /ws/tablero con reconexión automática. Los callbacks se leen desde una ref
// para no reabrir el socket en cada render.
export function useTableroSocket({ apiBase, token = "", onMessage, onOpen }) {
  const [connected, setConnected] = useState(false);
  const callbacks = useRef({ onMessage, onOpen });

  useEffect(() => {
    callbacks.current = { onMessage, onOpen };
  });

  useEffect(() => {
    let ws = null;
    let timer = null;
    let stopped = false;

    const connect = () => {
      if (stopped) return;
      try {
        ws = new WebSocket(buildWsUrl(apiBase, token));
      } catch {
        setConnected(false);
        timer = setTimeout(connect, WS_RECONNECT_MS);
        return;
      }
      ws.onopen = () => {
        setConnected(true);
        callbacks.current.onOpen?.();
      };
      ws.onmessage = (ev) => {
        let msg;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          msg = { raw: ev.data };
        }
        callbacks.current.onMessage?.(msg);
      };
      ws.onerror = () => setConnected(false);
      ws.onclose = () => {
        setConnected(false);
        if (!stopped) timer = setTimeout(connect, WS_RECONNECT_MS);
      };
    };

    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      if (ws) {
        ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
        try {
          ws.close();
        } catch {
          /* ya cerrado */
        }
      }
    };
  }, [apiBase, token]);

  return { connected };
}
