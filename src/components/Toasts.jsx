import { useEffect, useRef, useState } from "react";
import { Icons } from "./Icons";

const DEFAULT_MS = 4500;

function Toast({ toast, onRemove }) {
  const [leaving, setLeaving] = useState(false);
  const remaining = useRef(toast.duration || DEFAULT_MS);
  const startedAt = useRef(Date.now());
  const timer = useRef(null);

  const dismiss = () => {
    clearTimeout(timer.current);
    setLeaving(true);
    setTimeout(() => onRemove(toast.id), 420);
  };
  const start = () => {
    startedAt.current = Date.now();
    timer.current = setTimeout(dismiss, remaining.current);
  };
  const pause = () => {
    clearTimeout(timer.current);
    remaining.current -= Date.now() - startedAt.current;
  };

  useEffect(() => {
    start();
    const onVis = () => (document.hidden ? pause() : start());
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", onVis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ck = toast.kind === "bad" ? "err" : toast.kind === "wait" ? "warn" : "";
  return (
    <div
      className={`toast${leaving ? " leaving" : ""}`}
      onMouseEnter={pause}
      onMouseLeave={start}
    >
      <div className={`toast-ck ${ck}`}>{toast.kind === "bad" ? "!" : toast.kind === "wait" ? "•" : Icons.check}</div>
      <div className="toast-body">
        <b>{toast.title}</b>
        {toast.subtitle && <small>{toast.subtitle}</small>}
      </div>
      {toast.actionLabel && (
        <button
          type="button"
          className="toast-act"
          onClick={() => {
            toast.onAction?.();
            dismiss();
          }}
        >
          {toast.actionLabel}
        </button>
      )}
    </div>
  );
}

export function Toasts({ toasts, remove }) {
  return (
    <div className="toast-region" aria-live="polite" aria-atomic="true">
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} onRemove={remove} />
      ))}
    </div>
  );
}
