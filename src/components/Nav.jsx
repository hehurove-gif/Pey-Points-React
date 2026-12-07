import { TABS } from "../config/constants";
import { useApp } from "../context/AppContext";
import { Icons } from "./Icons";

export function Sidebar() {
  const { tab, setTab, backend, dev } = useApp();
  return (
    <aside aria-label="Navegación principal">
      <div className="logo">
        <span className="logo-mark" aria-hidden="true">P</span>
        <span>PeyPoints</span>
      </div>
      <nav>
        {TABS.map((t) => (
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
      {backend.devAllowed && (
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
  const { tab, setTab } = useApp();
  return (
    <nav className="tabbar" aria-label="Navegación móvil">
      {TABS.map((t) => (
        <button key={t.id} type="button" className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>
          {Icons[t.icon]}
          <span>{t.mobileLabel}</span>
        </button>
      ))}
    </nav>
  );
}
