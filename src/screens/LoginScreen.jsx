import { useState } from "react";
import { Alert, InputBox } from "../components/Ui";

export function LoginScreen({ auth, apiBase }) {
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);

  return (
    <div className="login-wrap">
      <form
        className="card login-card"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (usuario.trim() && password) auth.login(usuario, password);
        }}
      >
        <div className="logo login-logo">
          <span className="logo-mark" aria-hidden="true">P</span>
          <span>PeyPoints</span>
        </div>
        <h1 className="login-title">Iniciar sesión</h1>
        <div className="hint mb-16">Accede con tu usuario del comercio.</div>

        <div className="field">
          <label className="lbl" htmlFor="loginUser">Usuario</label>
          <InputBox>
            <input
              id="loginUser"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              maxLength={60}
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              autoFocus
            />
          </InputBox>
        </div>
        <div className="field">
          <label className="lbl" htmlFor="loginPass">Contraseña</label>
          <InputBox>
            <input
              id="loginPass"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="button" className="toast-act" onClick={() => setShow((v) => !v)} aria-pressed={show}>
              {show ? "Ocultar" : "Ver"}
            </button>
          </InputBox>
        </div>

        {auth.error && <Alert kind="bad" role="alert">{auth.error}</Alert>}

        <button type="submit" className="btn b-brand" disabled={auth.loading || !usuario.trim() || !password}>
          {auth.loading ? "Entrando…" : "Entrar"}
        </button>
        <button type="button" className="btn b-line mt-10" onClick={auth.retry}>Reintentar conexión</button>
        <div className="hint mt-12 login-api">API: {apiBase}</div>
      </form>
    </div>
  );
}
