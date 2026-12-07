import { useCallback, useState } from "react";

let nextId = 1;
const MAX_VISIBLE = 3;

// kind: 'ok' | 'wait' | 'bad'. Reemplaza showToast() que creaba nodos DOM a mano.
export function useToasts() {
  const [toasts, setToasts] = useState([]);

  const show = useCallback((opts) => {
    const id = nextId++;
    setToasts((prev) => [{ id, ...opts }, ...prev].slice(0, MAX_VISIBLE));
    return id;
  }, []);

  const remove = useCallback((id) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  return { toasts, show, remove };
}
