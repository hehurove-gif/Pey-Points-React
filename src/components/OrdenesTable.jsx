import { formatMxn } from "../utils/format";
import { StatusPill } from "./StatusPill";

function Acciones({ orden, onSimular, onExpirar, onReenviar }) {
  if (orden.estado === "PENDING") {
    return (
      <>
        <button className="small success" onClick={() => onSimular(orden.num_ref)}>
          Simular Pago
        </button>
        <button className="small warn" onClick={() => onExpirar(orden.num_ref)}>
          Expirar
        </button>
      </>
    );
  }
  if (orden.estado === "EXPIRED") {
    return (
      <button className="small primary" onClick={() => onReenviar(orden.num_ref)}>
        Reenviar
      </button>
    );
  }
  return <span className="muted">Completada</span>;
}

function Cuerpo({ ordenes, error, ...acciones }) {
  if (error) {
    return (
      <tr>
        <td colSpan={6} className="muted">
          Error al cargar órdenes: {error}
        </td>
      </tr>
    );
  }
  if (ordenes === null) {
    return (
      <tr>
        <td colSpan={6} className="muted">
          Cargando órdenes...
        </td>
      </tr>
    );
  }
  if (!ordenes.length) {
    return (
      <tr>
        <td colSpan={6} className="muted">
          Sin órdenes registradas.
        </td>
      </tr>
    );
  }
  return ordenes.map((o) => (
    <tr key={o.num_ref}>
      <td className="mono">{o.num_ref}</td>
      <td>
        {o.cliente_nombre}
        <br />
        <span className="muted mono">{o.cliente_telefono}</span>
      </td>
      <td>{formatMxn(o.monto_mxn)}</td>
      <td>{o.canal}</td>
      <td>
        <StatusPill estado={o.estado} />
      </td>
      <td className="btns">
        <Acciones orden={o} {...acciones} />
      </td>
    </tr>
  ));
}

export function OrdenesTable({ ordenes, error, onReload, onSimular, onExpirar, onReenviar }) {
  return (
    <section className="card col-7">
      <h2>
        <span>3. Órdenes Recientes (/api/ordenes)</span>
        <button className="small" onClick={onReload}>
          Actualizar tabla
        </button>
      </h2>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Referencia</th>
              <th>Cliente</th>
              <th>Monto</th>
              <th>Canal</th>
              <th>Estado</th>
              <th>Acciones de Prueba</th>
            </tr>
          </thead>
          <tbody>
            <Cuerpo
              ordenes={ordenes}
              error={error}
              onSimular={onSimular}
              onExpirar={onExpirar}
              onReenviar={onReenviar}
            />
          </tbody>
        </table>
      </div>
    </section>
  );
}
