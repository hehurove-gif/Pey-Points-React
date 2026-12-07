import { useCallback, useState } from "react";
import { formatTime, stringifyDetail } from "../utils/format";

const MAX_ENTRIES = 200;
let nextId = 0;

// Log de la consola (más reciente primero). Reemplaza appendWsLog/clearWsLog.
export function useLog() {
  const [entries, setEntries] = useState([]);

  const append = useCallback((tag, detail, isPaid = false) => {
    const entry = { id: nextId++, time: formatTime(), tag, text: stringifyDetail(detail), isPaid };
    setEntries((prev) => [entry, ...prev].slice(0, MAX_ENTRIES));
  }, []);

  const clear = useCallback(() => setEntries([]), []);

  return { entries, append, clear };
}
