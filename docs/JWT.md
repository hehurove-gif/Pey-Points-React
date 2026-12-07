# Plan de autenticación con JWT (documentado, NO implementado)

> Estado: propuesta. No hay código de autenticación activo ni en el front ni en el backend.
> El backend (`Ander8aq/peypoints-backend`) no se modifica: `context.txt` lo prohíbe.
> Un prototipo del lado del front existió en el commit `5037cd2` (revertido a petición del equipo);
> sigue en el historial y se recupera con `git revert <commit-del-revert>` o `git cherry-pick 5037cd2`.

## 1. Por qué

Pruebas de caja negra del documento *Ideas App*: "que el usuario no pase a admin".
Hoy ese requisito **no se puede cumplir**: el backend no tiene usuarios, roles ni sesiones, así que
cualquiera que conozca la URL puede cobrar, canjear cupones, leer clientes y cambiar las reglas de
lealtad (`PUT /api/negocio/config`), y también usar `/api/dev/*` si `ALLOW_DEV_SIMULATION=true`.
Ocultar botones en el front no protege nada: la protección tiene que estar en el servidor.

## 2. Diseño propuesto

| Decisión | Elección | Motivo |
|---|---|---|
| Tipo de token | JWT HS256 firmado por el backend | Un solo servicio, sin proveedor externo |
| Librería | Biblioteca estándar (`hmac`, `hashlib`) o `PyJWT` | La estándar evita una dependencia nueva |
| Contraseñas | `scrypt` con sal aleatoria (`hashlib.scrypt`) | Sin dependencias; resistente a fuerza bruta |
| Roles | `admin` (reglas, dev) y `cajero` (cobrar, clientes, canjear) | Cubre "que no pase a admin" |
| Usuarios | Variable de entorno `AUTH_USERS` (sin migración de BD) | Para el hackatón; luego pasar a tabla `Usuario` |
| Vigencia | 8 h, sin refresh token | Simple; al expirar se vuelve a entrar |
| Almacenamiento en el front | `sessionStorage` | Se borra al cerrar la pestaña |
| Interruptor | `AUTH_ENABLED` (por defecto `false`) | Se puede desplegar sin romper nada y activar después |

Payload del token: `{ "sub": "ana", "rol": "admin", "iat": …, "exp": … }`.

## 3. Cambios en el backend

| Archivo | Cambio |
|---|---|
| `app/security.py` (nuevo) | `hash_password`, `verify_password`, `create_token`, `decode_token` |
| `app/auth.py` (nuevo) | Router `POST /api/auth/login` y dependencias `require_user`, `require_admin`, `ws_authorized` |
| `app/config.py` | Campos `auth_enabled`, `jwt_secret`, `jwt_ttl_seconds`, `auth_users`; validar que el secreto tenga ≥ 32 caracteres si `auth_enabled` |
| `app/main.py` | `include_router(auth_router)`, `dependencies=[Depends(...)]` en rutas, chequeo del token en el WebSocket y `Authorization` permitido en CORS |
| `tests/` | Pruebas de login, 401, 403 y WebSocket (sección 6) |
| `.env` / despliegue | `AUTH_ENABLED`, `JWT_SECRET`, `AUTH_USERS` |

Sin migraciones de base de datos ni dependencias nuevas.

### Qué ruta exige qué

| Ruta | Acceso |
|---|---|
| `GET /health` | Pública |
| `POST /api/auth/login` | Pública (con límite de intentos) |
| Webhooks de Pey | Públicos (ya validan firma Standard Webhooks) |
| `GET /api/productos` | Usuario |
| `POST /api/ordenes/cobrar`, `GET /api/ordenes`, `…/{ref}/reenviar`, `…/{ref}/expirar` | Usuario |
| `GET /api/clientes/{tel}`, `POST /api/recompensas/{codigo}/canjear` | Usuario |
| `GET /api/negocio/config` | Usuario (el front lo usa para saber si hay que pedir login) |
| `PUT /api/negocio/config` | **Admin** |
| `GET /dev-console`, `POST /api/dev/simular-pago/{ref}` | **Admin** |
| `WS /ws/tablero?token=<jwt>` | Usuario (los navegadores no pueden enviar cabeceras en WebSocket) |

### Código de referencia (no aplicado)

```python
# security.py: firma y verificación
def create_token(usuario, rol, secret, ttl=8 * 3600):
    now = int(time.time())
    header = b64e(json.dumps({"alg": "HS256", "typ": "JWT"}).encode())
    payload = b64e(json.dumps({"sub": usuario, "rol": rol, "iat": now, "exp": now + ttl}).encode())
    sig = b64e(hmac.new(secret.encode(), f"{header}.{payload}".encode(), hashlib.sha256).digest())
    return f"{header}.{payload}.{sig}"

def decode_token(token, secret):
    header_b64, payload_b64, sig_b64 = token.split(".")
    if json.loads(b64d(header_b64)).get("alg") != "HS256":   # bloquea "alg: none"
        return None
    esperada = hmac.new(secret.encode(), f"{header_b64}.{payload_b64}".encode(), hashlib.sha256).digest()
    if not hmac.compare_digest(esperada, b64d(sig_b64)):      # tiempo constante
        return None
    payload = json.loads(b64d(payload_b64))
    return payload if payload["exp"] > time.time() else None
```

```python
# auth.py: dependencias de FastAPI
def require_user(authorization: str | None = Header(None), settings=Depends(get_settings)):
    if not settings.auth_enabled:
        return {"sub": "anonimo", "rol": "admin"}             # comportamiento actual
    esquema, _, token = (authorization or "").partition(" ")
    payload = decode_token(token, settings.jwt_secret) if esquema.lower() == "bearer" else None
    if not payload:
        raise HTTPException(401, "Sesión inválida o expirada.", headers={"WWW-Authenticate": "Bearer"})
    return payload

def require_admin(user=Depends(require_user)):
    if user["rol"] != "admin":
        raise HTTPException(403, "Solo un administrador puede hacer esto.")
    return user
```

```python
# main.py
app.include_router(auth_router)
@app.put("/api/negocio/config", dependencies=[Depends(require_admin)])
@app.post("/api/ordenes/cobrar", dependencies=[Depends(require_user)])
# …el resto de rutas /api/* con require_user; /api/dev/* y /dev-console con require_admin

@app.websocket("/ws/tablero")
async def websocket_tablero(websocket: WebSocket):
    if not ws_authorized(websocket, settings):   # lee ?token=
        await websocket.close(code=4401)
        return
    ...
```

Usuarios en `.env` (un hash por usuario):

```bash
AUTH_ENABLED=true
JWT_SECRET=<python -c "import secrets; print(secrets.token_urlsafe(48))">
AUTH_USERS=admin:scrypt$<sal>$<hash>:admin;caja:scrypt$<sal>$<hash>:cajero
```

## 4. Cambios en el front (este repo)

| Archivo | Cambio |
|---|---|
| `src/utils/jwt.js` (nuevo) | Decodifica el payload (sin verificar firma) para mostrar usuario, rol y expiración |
| `src/utils/session.js` (nuevo) | Lee, guarda y borra el token en `sessionStorage` |
| `src/hooks/useAuth.js` (nuevo) | Estados `checking → open / login / authed`, `login`, `logout`, cierre automático al expirar |
| `src/screens/LoginScreen.jsx` (nuevo) | Formulario de usuario y contraseña con errores diferenciados (401, 429, sin conexión) |
| `src/api/client.js` | Cabecera `Authorization: Bearer`, `login()`, detección de si el backend exige sesión, 401 → cerrar sesión, token en la URL del WebSocket |
| `src/hooks/useTableroSocket.js` | Reconecta cuando cambia el token |
| `src/App.jsx` | Muestra el login o la app según el estado de sesión; la app se reinicia al cambiar de usuario |
| `src/context/AppContext.jsx` | Recibe `auth` y el 401 global |
| `src/components/Nav.jsx`, `DevPanel.jsx` | Usuario y "Cerrar sesión"; Lealtad y modo desarrollador solo para `admin` |
| `src/utils/jwt.test.js` (nuevo) | 4 pruebas de decodificación y expiración |

Detalle importante: el front **detecta** si el backend exige sesión llamando a `GET /api/negocio/config`.
Si responde 200 sin token, funciona como hoy (sin login); si responde 401, muestra el login. Así el mismo
build sirve antes y después de que el backend active `AUTH_ENABLED`.

## 5. Flujo

```
Front                                   Backend
  │  GET /api/negocio/config (sin token)  │
  │ ───────────────────────────────────▶ │  401 → mostrar login
  │  POST /api/auth/login {usuario, pwd}  │
  │ ───────────────────────────────────▶ │  verifica scrypt → firma JWT
  │ ◀─────────── {access_token, rol} ──── │
  │  GET /api/… Authorization: Bearer …   │  valida firma y exp → 200 / 401 / 403
  │  WS /ws/tablero?token=…               │  valida token → acepta o cierra (4401)
  │  (token vence) → 401 → login          │
```

Contrato: `POST /api/auth/login` `{usuario, password}` → `{access_token, token_type, rol, expira_en}`;
401 credenciales malas, 429 demasiados intentos (5 fallos en 5 min por IP).

## 6. Pruebas que lo verifican

- Sin token → 401 en cualquier ruta `/api/*` protegida; con token de `cajero` → 200 en cobrar y 403 en `PUT /api/negocio/config` (esta es la prueba de "no pasar a admin").
- Token con firma alterada, rol cambiado a mano (`cajero` → `admin`), expirado o con `alg: none` → 401.
- Login con contraseña incorrecta y con usuario inexistente → mismo 401 y tiempo parecido.
- 6.º intento fallido seguido → 429.
- WebSocket sin token o con token inválido → cierre 4401.
- `AUTH_ENABLED=false` → todo igual que hoy (las pruebas actuales del backend siguen pasando).
- Front: cajero no ve Lealtad ni modo desarrollador; al expirar el token vuelve al login.

Con un prototipo en Python se comprobaron firma, manipulación, expiración y `alg: none`, y que el front
lee tokens generados por Python; no se ejecutó el código de FastAPI.

## 7. Orden de despliegue sugerido

1. Backend con `AUTH_ENABLED=false` (nada cambia para nadie).
2. Crear usuarios y secreto en el entorno; probar login con `curl`.
3. Publicar el front con soporte de sesión.
4. Activar `AUTH_ENABLED=true`; verificar las pruebas de la sección 6.
5. Desactivar `ALLOW_DEV_SIMULATION` en producción.

## 8. Límites y riesgos

- Un XSS podría leer el token de `sessionStorage`. La mitigación fuerte es una cookie `HttpOnly` con
  protección CSRF (más trabajo de backend).
- El token del WebSocket viaja en la URL y puede quedar en logs del proxy; usar HTTPS y no registrar la query.
- Sin refresh token ni revocación: un token robado vale hasta que expira. Para revocar, cambiar `JWT_SECRET`
  (cierra todas las sesiones).
- El límite de intentos está en memoria: con varios procesos hay que moverlo a Redis o al proxy.
- Usuarios en variable de entorno no escala: el siguiente paso es una tabla `Usuario` ligada a `NegocioConfig`
  (multi-comercio) con migración.
- Esfuerzo estimado: backend ~½ día con pruebas; front ~½ día (ya prototipado en `5037cd2`).
