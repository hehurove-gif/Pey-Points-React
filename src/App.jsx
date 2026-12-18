import { AppProvider, useApp } from "./context/AppContext";
import { DevPanel } from "./components/DevPanel";
import { Sidebar, TabBar } from "./components/Nav";
import { OrderModal } from "./components/OrderModal";
import { RewardModal } from "./components/RewardModal";
import { Toasts } from "./components/Toasts";
import { AuditoriaScreen } from "./screens/AuditoriaScreen";
import { ClientesScreen } from "./screens/ClientesScreen";
import { CobrarScreen } from "./screens/CobrarScreen";
import { LealtadScreen } from "./screens/LealtadScreen";
import { MiTarjetaScreen } from "./screens/MiTarjetaScreen";
import { VivoScreen } from "./screens/VivoScreen";

const SCREENS = {
  cobrar: CobrarScreen,
  vivo: VivoScreen,
  clientes: ClientesScreen,
  lealtad: LealtadScreen,
  auditoria: AuditoriaScreen,
  tarjeta: MiTarjetaScreen,
};

function Shell() {
  const { tab, toasts, announcer, role } = useApp();
  const Screen = SCREENS[tab] || (role === "cliente" ? MiTarjetaScreen : CobrarScreen);
  return (
    <>
      <Toasts toasts={toasts.toasts} remove={toasts.remove} />
      <div className="sr-only" role="status" aria-live="polite">{announcer.message}</div>
      <div className="app">
        <Sidebar />
        <main>
          <Screen key={tab} />
          {role === "admin" && <DevPanel />}
        </main>
      </div>
      <TabBar />
      <footer className="app-credit">
        Developed by{" "}
        <a href="https://hetor.dev" target="_blank" rel="noopener noreferrer">
          Hetor
        </a>
      </footer>
      {role === "admin" && <OrderModal />}
      {role === "admin" && <RewardModal />}
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
