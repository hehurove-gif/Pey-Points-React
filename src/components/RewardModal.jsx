import { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext";
import { normalizeExpediente } from "../utils/normalize";
import { CopyButton } from "./CopyButton";
import { Icons } from "./Icons";

// Aviso de recompensa liberada. El canje se hace en Cobrar o en Clientes, para no duplicar la acción.
export function RewardModal() {
  const { reward, closeReward, api } = useApp();
  const ref = useRef(null);
  const [detail, setDetail] = useState({ codigo: "", text: "" });

  useEffect(() => {
    const dialog = ref.current;
    if (reward && dialog && !dialog.open) dialog.showModal();
  }, [reward]);

  // El evento del WebSocket solo trae el código; la descripción está en el expediente.
  useEffect(() => {
    if (!reward?.telefono) return undefined;
    let cancelled = false;
    api
      .cliente(reward.telefono)
      .then((c) => {
        const found = normalizeExpediente(c).cupones.find((x) => x.codigo === reward.codigo);
        if (!cancelled && found) setDetail({ codigo: found.codigo, text: found.descripcion });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [api, reward]);

  if (!reward) return null;

  return (
    <dialog ref={ref} className="reward-dialog" aria-labelledby="rewardTitle" onClose={closeReward}>
      <div className="success-check">{Icons.check}</div>
      <h2 id="rewardTitle">¡Recompensa liberada!</h2>
      <div className="hint">{reward.cliente}</div>
      <b className="reward-desc">{detail.codigo === reward.codigo ? detail.text : "Cupón nuevo"}</b>
      <div className="coupon-code">{reward.codigo}</div>
      <div className="btn-row reward-actions">
        <CopyButton text={reward.codigo} />
        <button type="button" className="btn b-brand btn-sm" onClick={() => ref.current.close()} autoFocus>
          Continuar
        </button>
      </div>
    </dialog>
  );
}
