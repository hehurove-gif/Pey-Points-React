import { useLayoutEffect, useRef } from "react";

// Animación FLIP de filas (solo transform, nunca height) cuando cambia el orden de la lista.
// Cada fila debe llevar data-ref. `signature` cambia cuando cambia el contenido de la lista.
export function useFlip(containerRef, signature) {
  const previous = useRef(new Map());

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) {
      previous.current = new Map();
      return;
    }
    const nodes = Array.from(container.querySelectorAll("[data-ref]"));
    const current = new Map(nodes.map((n) => [n.dataset.ref, n.getBoundingClientRect().top]));
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (!reduce) {
      nodes.forEach((node) => {
        const before = previous.current.get(node.dataset.ref);
        if (before == null) return;
        const dy = before - current.get(node.dataset.ref);
        if (Math.abs(dy) <= 1) return;
        node.style.transition = "none";
        node.style.transform = `translateY(${dy}px)`;
        requestAnimationFrame(() => {
          node.style.transition = "transform 200ms var(--ease-out)";
          node.style.transform = "translateY(0)";
        });
      });
    }
    previous.current = current;
  }, [containerRef, signature]);
}
