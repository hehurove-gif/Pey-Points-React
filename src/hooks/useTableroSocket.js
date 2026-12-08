import { useEffect, useRef, useState } from "react";
import { buildWsUrl } from "../api/client";
import { WS_PING_MS, WS_RECONNECT_MS } from "../config/constants";

// Conexión a /ws/tablero con reconexión automática. Los callbacks se leen desde una ref
// para no reabrir el socket en cada render.
export function useTableroSocket({ apiBase, onMessage, onOpen }) {
  const [connected, setConnected] = useState(false);
  const callbacks = useRef({ onMessage, onOpen });

  useEffect(() => {
    callbacks.current = { onMessage, onOpen };
  });

  useEffect(() => {
    let ws = null;
    let timer = null;
    let heartbeat = null;
    let stopped = false;

    const connect = () => {
      if (stopped) return;
      try {
        ws = new WebSocket(buildWsUrl(apiBase));
      } catch {
        setConnected(false);
        timer = setTimeout(connect, WS_RECONNECT_MS);
        return;
      }
      ws.onopen = () => {
        setConnected(true);
        clearInterval(heartbeat);
        heartbeat = setInterval(() => ws.readyState === WebSocket.OPEN && ws.send("ping"), WS_PING_MS);
        callbacks.current.onOpen?.();
      };
      ws.onmessage = (ev) => {
        let msg;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          msg = { raw: ev.data };
        }
        if (msg?.evento !== "PONG") callbacks.current.onMessage?.(msg);
      };
      ws.onerror = () => setConnected(false);
      ws.onclose = () => {
        clearInterval(heartbeat);
        setConnected(false);
        if (!stopped) timer = setTimeout(connect, WS_RECONNECT_MS);
      };
    };

    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      clearInterval(heartbeat);
      if (ws) {
        ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
        try {
          ws.close();
        } catch {
          /* ya cerrado */
        }
      }
    };
  }, [apiBase]);

  return { connected };
}
