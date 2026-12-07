import { useState } from "react";
import { resolveApiBase } from "./config/params";
import { AppProvider, useApp } from "./context/AppContext";
import { DevPanel } from "./components/DevPanel";
import { Sidebar, TabBar } from "./components/Nav";
import { OrderModal } from "./components/OrderModal";
import { Toasts } from "./components/Toasts";
import { useAuth } from "./hooks/useAuth";
import { ClientesScreen } from "./screens/ClientesScreen";
import { CobrarScreen } from "./screens/CobrarScreen";
import { LealtadScreen } from "./screens/LealtadScreen";
import { LoginScreen } from "./screens/LoginScreen";
import { VivoScreen } from "./screens/VivoScreen";

const SCREENS = {
  cobrar: CobrarScreen,
  vivo: VivoScreen,
  clientes: ClientesScreen,
  lealtad: LealtadScreen,
};

function Shell() {
  const { tab, toasts, announcer, auth } = useApp();
  const Screen = SCREENS[tab === "lealtad" && !auth.isAdmin ? "cobrar" : tab] || CobrarScreen;
  return (
    <>
      <Toasts toasts={toasts.toasts} remove={toasts.remove} />
      <div className="sr-only" role="status" aria-live="polite">{announcer.message}</div>
      <div className="app">
        <Sidebar />
        <main>
          <Screen key={tab} />
          <DevPanel />
        </main>
      </div>
      <TabBar />
      <OrderModal />
    </>
  );
}

export default function App() {
  const [apiBase, setApiBase] = useState(resolveApiBase);
  const auth = useAuth(apiBase);

  if (auth.status === "checking") {
    return <div className="login-wrap" role="status" aria-live="polite"><span className="hint">Conectando con el servidor…</span></div>;
  }
  if (auth.status === "login") return <LoginScreen auth={auth} apiBase={apiBase} />;

  // key = token: al iniciar/cerrar sesión se reinicia todo el estado (órdenes, cobro activo, cupones).
  return (
    <AppProvider key={auth.token || "open"} apiBase={apiBase} setApiBase={setApiBase} auth={auth}>
      <Shell />
    </AppProvider>
  );
}
