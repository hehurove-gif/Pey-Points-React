// El token vive en sessionStorage: se borra al cerrar la pestaña (menos exposición que localStorage).
const KEY = "peypoints_token";

export function readToken() {
  try {
    return sessionStorage.getItem(KEY) || "";
  } catch {
    return "";
  }
}
export function storeToken(token) {
  try {
    sessionStorage.setItem(KEY, token);
  } catch {
    /* almacenamiento no disponible: la sesión dura lo que dure la pestaña en memoria */
  }
}
export function clearToken() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* nada que limpiar */
  }
}
