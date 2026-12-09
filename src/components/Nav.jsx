import { CLIENT_TABS, ROLES, TABS } from "../config/constants";
import { useApp } from "../context/AppContext";
import { Icons } from "./Icons";

export function Sidebar() {
  const { tab, setTab, backend, dev, role, setRole } = useApp();
  const tabs = role === "cliente" ? CLIENT_TABS : TABS;
  return (
    <aside aria-label="Navegación principal">
      <div className="logo">
        <span className="logo-mark" aria-hidden="true">P</span>
        <span>PeyPoints</span>
      </div>
      <nav>
        {tabs.map((t) => (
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
      <div className="dev-footer">
        <label className="lbl" htmlFor="roleSel">Vista</label>
        <select id="roleSel" className="role-select" value={role} onChange={(e) => setRole(e.target.value)}>
          {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {role === "admin" && backend.devAllowed && (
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
  const { tab, setTab, role } = useApp();
  const tabs = role === "cliente" ? CLIENT_TABS : TABS;
  return (
    <nav className="tabbar" aria-label="Navegación móvil">
      {tabs.map((t) => (
        <button key={t.id} type="button" className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>
          {Icons[t.icon]}
          <span>{t.mobileLabel}</span>
        </button>
      ))}
    </nav>
  );
}
