import { useState } from "react";

// Copia un texto al portapapeles. Si el navegador no lo permite (p. ej. sin HTTPS), lo avisa.
export function CopyButton({ text }) {
  const [label, setLabel] = useState("Copiar");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setLabel("Copiado ✓");
    } catch {
      setLabel("No se pudo copiar");
    }
    setTimeout(() => setLabel("Copiar"), 1600);
  };

  return (
    <button type="button" className="btn b-neutral btn-sm" onClick={copy} aria-live="polite">
      {label}
    </button>
  );
}
