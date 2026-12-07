import { ClienteExpediente } from "./components/ClienteExpediente";
import { CobroForm } from "./components/CobroForm";
import { ConexionCard } from "./components/ConexionCard";
import { ConfigLealtad } from "./components/ConfigLealtad";
import { Header } from "./components/Header";
import { OrdenesTable } from "./components/OrdenesTable";
import { WsLog } from "./components/WsLog";
import { useCatalogo } from "./hooks/useCatalogo";
import { useCliente } from "./hooks/useCliente";
import { useCobroForm } from "./hooks/useCobroForm";
import { useConfigNegocio } from "./hooks/useConfigNegocio";
import { useConnection } from "./hooks/useConnection";
import { useCrearCobro } from "./hooks/useCrearCobro";
import { useHealth } from "./hooks/useHealth";
import { useLog } from "./hooks/useLog";
import { useOrdenActions } from "./hooks/useOrdenActions";
import { useOrdenes } from "./hooks/useOrdenes";
import { useTableroSocket } from "./hooks/useTableroSocket";

export default function App() {
  const { baseUrl, draft, setDraft, apply, reset, refreshKey, apiFetch } = useConnection();
  const log = useLog();

  const health = useHealth(apiFetch, refreshKey, log.append);
  const catalogo = useCatalogo(apiFetch, refreshKey, log.append);
  const cobro = useCobroForm(catalogo);
  const ordenes = useOrdenes(apiFetch, refreshKey);
  const cliente = useCliente({ apiFetch, refreshKey, log: log.append });
  const crearCobro = useCrearCobro({ apiFetch, reloadOrdenes: ordenes.reload });
  const acciones = useOrdenActions({
    apiFetch,
    log: log.append,
    reloadOrdenes: ordenes.reload,
    reloadCliente: cliente.load,
  });
  const config = useConfigNegocio({ apiFetch, refreshKey, onSaved: cliente.load });

  const socket = useTableroSocket({
    baseUrl,
    refreshKey,
    onEvent: (msg) => {
      const isPaid = msg.evento === "PAGO_CONFIRMADO";
      log.append(msg.evento || "MENSAJE", msg.data || msg, isPaid);
      if (isPaid) {
        ordenes.reload();
        if (msg.data?.telefono) cliente.consultar(msg.data.telefono);
      }
    },
    onRaw: (text) => log.append("RAW", text),
    onWarn: (text) => log.append("WARN", text),
  });

  const handlePing = () => {
    if (socket.sendPing()) log.append("CLIENT -> SERVER", "ping");
  };

  const handleSeed = (telefono, nombre) => {
    cobro.setCliente(telefono, nombre);
    cliente.consultar(telefono);
  };

  return (
    <>
      <Header health={health} wsState={socket.state} wsUrl={socket.url} baseUrl={baseUrl} />
      <main className="app-main">
        <ConexionCard
          draft={draft}
          onDraftChange={setDraft}
          onApply={apply}
          onReset={reset}
          onPing={handlePing}
        />
        <CobroForm
          form={cobro.form}
          onField={cobro.setField}
          catalogo={catalogo}
          prodIdx={cobro.prodIdx}
          onSelectProduct={cobro.selectProduct}
          onSeed={handleSeed}
          onSubmit={() => crearCobro.crear(cobro.form)}
          enviando={crearCobro.enviando}
          resultado={crearCobro.resultado}
          puedeSimular={Boolean(crearCobro.ultimaRef)}
          onSimularUltima={() => acciones.simularPago(crearCobro.ultimaRef)}
        />
        <WsLog entries={log.entries} onClear={log.clear} />
        <OrdenesTable
          ordenes={ordenes.ordenes}
          error={ordenes.error}
          onReload={ordenes.reload}
          onSimular={acciones.simularPago}
          onExpirar={acciones.expirar}
          onReenviar={acciones.reenviar}
        />
        <ClienteExpediente
          tel={cliente.tel}
          onTelChange={cliente.setTel}
          onConsultar={cliente.consultar}
          cliente={cliente.cliente}
          error={cliente.error}
          onCanjear={cliente.canjear}
        />
        <ConfigLealtad config={config} />
      </main>
    </>
  );
}
