# JWT para peypoints-backend (parche NO aplicado)

`context.txt` prohíbe modificar funciones del backend, así que esto **no está aplicado**: es el código
listo para que quien mantiene el backend lo integre. El front (este repo) ya lo soporta y funciona igual
mientras el backend no exija sesión (`AUTH_ENABLED=false`).

Probado aquí: `security.py` (`python3 -m unittest test_security`, 3 pruebas) y que el front lee los tokens
que genera. `auth.py` no se pudo ejecutar (el entorno no tiene FastAPI): revísalo con `pytest` del backend.

## Pasos

1. Copiar `security.py` y `auth.py` a `app/`. No hay dependencias nuevas (solo biblioteca estándar).
2. `app/config.py`, dentro de `Settings`:
   ```python
   auth_enabled: bool = False
   jwt_secret: str = ""            # obligatorio si auth_enabled (>= 32 caracteres aleatorios)
   jwt_ttl_seconds: int = 8 * 3600
   auth_users: str = ""            # "admin:<hash>:admin;caja:<hash>:cajero"
   ```
   y un validador que falle al arrancar si `auth_enabled` y `len(jwt_secret) < 32`.
3. `app/main.py`:
   ```python
   from .auth import router as auth_router, require_user, require_admin, ws_authorized
   app.include_router(auth_router)
   ```
   - `dependencies=[Depends(require_user)]` en **todas** las rutas `/api/*` (cobrar, órdenes, reenviar,
     expirar, clientes, recompensas, productos y **también `GET /api/negocio/config`**: el front lo usa
     para saber si hay que pedir login).
   - `dependencies=[Depends(require_admin)]` en `PUT /api/negocio/config`, `/api/dev/*` y `/dev-console`.
   - Dejar públicos: `/health`, `/api/auth/login` y el router de webhooks (Pey firma esas llamadas).
   - WebSocket, antes de `ws_manager.connect(...)`:
     ```python
     if not ws_authorized(websocket, app_settings):
         await websocket.close(code=4401)
         return
     ```
4. CORS: permitir la cabecera `Authorization` (`allow_headers=["*"]` o incluirla) y el origen del front.
5. Usuarios: generar cada hash y ponerlos en `.env`:
   ```bash
   python -c "from app.security import hash_password as h; print(h(input('contraseña: ')))"
   AUTH_ENABLED=true
   JWT_SECRET=$(python -c "import secrets; print(secrets.token_urlsafe(48))")
   AUTH_USERS=admin:scrypt$...:admin;caja:scrypt$...:cajero
   ```
   (escapa los `$` si tu gestor de `.env` los interpreta).

## Contrato con el front
- `POST /api/auth/login` `{usuario, password}` → `{access_token, token_type, rol, expira_en}`; 401 credenciales
  malas, 429 demasiados intentos.
- Rutas protegidas: `Authorization: Bearer <jwt>`; 401 = sesión vencida (el front vuelve al login), 403 = sin permiso.
- JWT HS256 con `sub`, `rol` (`admin` | `cajero`), `iat`, `exp`.
- WebSocket: `/ws/tablero?token=<jwt>`.

## Límites (decirlos en la defensa)
- El front **oculta** Lealtad y el modo desarrollador al cajero, pero la protección real es `require_admin`.
- El token está en `sessionStorage` (se borra al cerrar la pestaña); un XSS podría leerlo. Mitigación fuerte:
  cookie `HttpOnly` + CSRF (requiere más cambios de backend).
- Sin refresh token: al expirar (8 h por defecto) hay que volver a entrar.
- Rate-limit de login en memoria: sirve con un solo proceso; con varios workers usar Redis/proxy.
