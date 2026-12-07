import { QRCodeSVG } from "qrcode.react";
import { pluralWord, initials } from "../utils/format";

export function Badge({ cls, children }) {
  return <span className={`badge ${cls}`}>{children}</span>;
}

export function Alert({ kind = "wait", role, children, action }) {
  return (
    <div className={`alert-box ${kind}`} role={role}>
      <span>{children}</span>
      {action}
    </div>
  );
}

export function Avatar({ name, phone, children }) {
  return <div className="av">{children ?? initials(name, phone)}</div>;
}

export function Stamps({ current, goal, complete = false }) {
  const total = Math.max(1, Math.min(20, Number(goal) || 5));
  const cur = Math.max(0, Number(current) || 0);
  return (
    <div className="stamps" aria-label={`${pluralWord(cur, "visita", "visitas")} de ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        const n = i + 1;
        const filled = n <= cur;
        const cls = filled ? (complete && n === total ? "stamp g" : "stamp f") : "stamp";
        return (
          <span key={n} className={cls}>
            {filled ? "✓" : n}
          </span>
        );
      })}
    </div>
  );
}

// QR real generado en el navegador a partir de `qr_data` (la cadena CoDi del backend).
export function QRBox({ data }) {
  if (!data) {
    return (
      <div className="qr-box">
        <div className="hint">El código QR aparecerá aquí cuando el proveedor lo envíe.</div>
      </div>
    );
  }
  const isImage = /^(data:image\/|https?:\/\/)/.test(data);
  return (
    <div className="qr-box">
      {isImage ? (
        <img src={data} alt="Código QR CoDi" />
      ) : (
        <>
          <QRCodeSVG value={data} size={200} marginSize={2} role="img" aria-label="Código QR CoDi" />
          <details className="qr-details">
            <summary>Ver cadena CoDi</summary>
            <div className="qr-raw">{data}</div>
          </details>
        </>
      )}
    </div>
  );
}

export function InputBox({ invalid, children }) {
  return <div className={`input-box${invalid ? " invalid" : ""}`}>{children}</div>;
}
