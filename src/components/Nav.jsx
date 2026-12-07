import { TABS } from "../config/constants";
import { useApp } from "../context/AppContext";
import { Icons } from "./Icons";

function visibleTabs(isAdmin) {
  return TABS.filter((t) => t.id !== "lealtad" || isAdmin); // cambiar reglas = solo administrador
}

export function Sidebar() {
  const { tab, setTab, backend, dev, auth } = useApp();
  return (
    <aside aria-label="Navegación principal">
      <div className="logo">
        <span className="logo-mark" aria-hidden="true">P</span>
        <span>PeyPoints</span>
      </div>
      <nav>
        {visibleTabs(auth.isAdmin).map((t) => (
          <button
            key={t.id}
            type="button"
            className={`nav-btn${tab === t.id ? " on" : ""}`}
            aria-current={tab === t.id ? "page" : undefined}
            onClick={() => setTab(t.id)}
          >
            {Icons[t.icon]}
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
      {auth.user && (
        <div className="session-box">
          <div className="session-user">
            <b>{auth.user.usuario}</b>
            {auth.user.rol === "admin" ? "Administrador" : "Cajero"}
          </div>
          <button type="button" className="session-btn" onClick={() => auth.logout()}>Cerrar sesión</button>
        </div>
      )}
      {backend.devAllowed && auth.isAdmin && (
        <div className="dev-footer">
          <button
            type="button"
            className="dev-toggle-btn"
            aria-pressed={dev.open}
            onClick={() => dev.setOpen(!dev.open)}
          >
            <span>Modo desarrollador</span>
            <span className="switch-pill" aria-hidden="true" />
          </button>
        </div>
      )}
    </aside>
  );
}

export function TabBar() {
  const { tab, setTab, auth } = useApp();
  return (
    <nav className="tabbar" aria-label="Navegación móvil">
      {visibleTabs(auth.isAdmin).map((t) => (
        <button key={t.id} type="button" className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>
          {Icons[t.icon]}
          <span>{t.mobileLabel}</span>
        </button>
      ))}
    </nav>
  );
}
