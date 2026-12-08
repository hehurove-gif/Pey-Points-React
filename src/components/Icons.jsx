// Iconos SVG mínimos (los mismos de la consola original).
const P = { viewBox: "0 0 24 24", "aria-hidden": "true" };

export const Icons = {
  cobrar: (
    <svg {...P}>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M3 10h18" />
    </svg>
  ),
  vivo: (
    <svg {...P}>
      <path d="M3 12h4l3-7 4 14 3-7h4" />
    </svg>
  ),
  clientes: (
    <svg {...P}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
    </svg>
  ),
  lealtad: (
    <svg {...P}>
      <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.2 6.5 20.2l1-6.2L3 9.6l6.2-.9z" />
    </svg>
  ),
  auditoria: (
    <svg {...P}>
      <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
      <path d="M8.5 12l2.5 2.5 4.5-5" />
    </svg>
  ),
  check: (
    <svg {...P}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
};
