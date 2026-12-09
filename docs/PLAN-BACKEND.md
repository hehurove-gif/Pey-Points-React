# Plan de correcciones del backend (`Ander8aq/peypoints-backend`)

Para quien mantiene el backend. Cada punto indica archivo, cambio y cómo probarlo. Los fallos B3, B4, B7, B8
y B9 se reprodujeron en local (ver `04-Auditoria-seguridad-y-rubrica.md` en el proyecto).

## Prioridad 1: antes de cobrar dinero real
| # | Archivo | Cambio | Prueba |
|---|---|---|---|
| B3 | `webhooks.py` (`process_verified_pey_event`) | Si el webhook trae `amount`, rechazar (422) cuando difiera de `orden.monto_mxn` (tolerancia 0.005) | Webhook de $0.01 contra orden de $100 no cambia el estado |
| B4 | `webhooks.py` | Si `orden.estado` ya es `REWARDED`, devolver ack sin premiar aunque cambie el `transactionId` | 3 avisos distintos, 1 solo sello |
| B2 | `config.py`, `render.yaml` | Quitar `DEFAULT_TEST_WEBHOOK_SECRET` como respaldo; en `test`/`live` fallar al arrancar si falta o es el de prueba | Arranque con `PEY_MODE=live` y sin secreto debe fallar |
| B5 | `config.py`, `render.yaml`, `.env.production.example` | `allow_dev_simulation` en `false` por defecto; `true` solo en local | `/api/dev/*` responde 403 |
| B12 | `pey_client.py` | En `test`/`live` sin API key, lanzar error en vez de caer a simulado | Arranque falla sin key |
| B1 | `main.py` | Dependencia de autenticación en todo `/api/*` salvo `/api/productos` y `/health`; roles `admin` y `cajero`. Partir de `docs/JWT.md` y del tutorial de seguridad de FastAPI | 401 sin token; `cajero` no puede `PUT /api/negocio/config` |

## Prioridad 2: privacidad y robustez
| # | Archivo | Cambio |
|---|---|---|
| B6 | `main.py`, `ws_manager.py` | Exigir token también en `/ws/tablero` (query `?token=`) y validar `Origin` |
| B7 | `webhooks.py` | Quitar `raw_audit_payload` del WebSocket o filtrar `metadata` (CLABE, `trackingKey`, `bankAccountId`). El front ya lo oculta al mostrarlo, pero los datos siguen viajando |
| B8 | `schemas.py` | Validar `regla_json` por modo con rangos (`visitas_meta` 2-20, `porcentaje_cashback` 0.005-0.5, `meta_mxn` 50-100000, umbrales Plata < Oro) |
| B9 | `static/dev_console.html`, `deploy/hostinger/index.html` | Dejar de publicar la consola HTML o escapar nombres antes de `innerHTML`. Publicar el front React |
| B10 | `main.py` | Límite de peticiones en `/api/ordenes/cobrar` por IP y por teléfono (p. ej. `slowapi`) |

## Prioridad 3: integración con Pey
| # | Archivo | Cambio |
|---|---|---|
| B11 | `pey_client.py` | No reintentar `POST /codi/pn` tras timeout (puede duplicar la solicitud); reintentar solo con 5xx explícito |
| B13 | `main.py` | Canje atómico: `UPDATE ... SET canjeado=true WHERE codigo=? AND canjeado=false` y revisar filas afectadas |
| P1 | `webhooks.py` | Deduplicar por el header `webhook-id` |
| P2 | nuevo | Conciliación con `GET /transaction/{id}` para órdenes `PENDING` si el webhook no llega, y expirarlas en el servidor (hoy solo expiran si el front lo pide) |
| P3 | `main.py` | Endpoint de agregados (cobrado hoy, ahorro total) y listado de clientes, que el front hoy arma con los últimos 100 cobros |
| P4 | `render.yaml` | Base persistente (SQLite en contenedor gratuito se borra al redesplegar) |

## Orden sugerido
1. B3 y B4 (pocas líneas, mayor riesgo). 2. B2, B5, B12 (configuración). 3. B1 + B6 (login). 4. B7, B8, B9, B10. 5. El resto.
