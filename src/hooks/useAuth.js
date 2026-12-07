import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createApi } from "../api/client";
import { clearToken, readToken, storeToken } from "../utils/session";
import { isExpired, secondsToExpiry, userFromToken } from "../utils/jwt";

// Estados: checking -> (open | login | authed).
//  open   = el backend no exige sesión (despliegue actual): la app funciona como antes.
//  login  = requiere iniciar sesión.  authed = hay un JWT vigente.
export function useAuth(apiBase) {
  const [token, setToken] = useState(() => {
    const t = readToken();
    const u = t ? userFromToken(t) : null;
    return u && !isExpired({ exp: u.exp }) ? t : "";
  });
  const [status, setStatus] = useState("checking");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const tokenRef = useRef(token);
  tokenRef.current = token;

  const logout = useCallback((reason = "") => {
    clearToken();
    setToken("");
    setStatus("login");
    setError(reason);
  }, []);

  // API solo para login y detección: no dispara el cierre de sesión global.
  const authApi = useMemo(() => createApi(apiBase, null, { getToken: () => tokenRef.current }), [apiBase]);

  const detect = useCallback(async () => {
    setStatus("checking");
    setError("");
    try {
      const required = await authApi.authRequired();
      setStatus(required ? "login" : tokenRef.current ? "authed" : "open");
    } catch (err) {
      // Sin respuesta: mostramos el login con el error para poder cambiar la URL / reintentar.
      setStatus("login");
      setError(err.status === 0 ? "No se pudo conectar con el servidor." : err.message);
    }
  }, [authApi]);

  useEffect(() => {
    detect();
  }, [detect]);

  const login = useCallback(
    async (usuario, password) => {
      setLoading(true);
      setError("");
      try {
        const res = await authApi.login(usuario.trim(), password);
        if (!res?.access_token) throw new Error("Respuesta de login inválida.");
        storeToken(res.access_token);
        tokenRef.current = res.access_token;
        setToken(res.access_token);
        setStatus("authed");
        return true;
      } catch (err) {
        setError(
          err.status === 401 || err.status === 422
            ? "Usuario o contraseña incorrectos."
            : err.status === 429
              ? "Demasiados intentos. Espera un momento."
              : err.status === 0
                ? "No se pudo conectar con el servidor."
                : err.message,
        );
        return false;
      } finally {
        setLoading(false);
      }
    },
    [authApi],
  );

  // Cierra la sesión justo cuando vence el token.
  useEffect(() => {
    if (!token) return undefined;
    const payload = { exp: userFromToken(token)?.exp };
    const secs = secondsToExpiry(payload);
    if (!Number.isFinite(secs)) return undefined;
    if (secs <= 0) {
      logout("Tu sesión expiró. Inicia sesión de nuevo.");
      return undefined;
    }
    const id = setTimeout(() => logout("Tu sesión expiró. Inicia sesión de nuevo."), Math.min(secs * 1000, 2 ** 31 - 1));
    return () => clearTimeout(id);
  }, [token, logout]);

  const user = useMemo(() => (token ? userFromToken(token) : null), [token]);

  return {
    status,
    token,
    user,
    error,
    loading,
    login,
    logout,
    retry: detect,
    // Sin sesión exigida (modo abierto) se asume administrador, igual que hoy.
    isAdmin: status === "open" || user?.rol === "admin",
    expire: () => logout("Tu sesión expiró. Inicia sesión de nuevo."),
  };
}
