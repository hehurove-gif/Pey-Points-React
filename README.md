# Pey Points React

Front en React de [peypoints-backend](https://github.com/Ander8aq/peypoints-backend), migrado desde
`app/static/dev_console.html` (un solo HTML de 687 líneas). El backend se mantiene sin cambios.

## Uso

```bash
cp .env.example .env     # ajusta VITE_API_URL
npm install
npm run dev              # http://localhost:5173
npm run build            # genera dist/ (estático, listo para Hostinger)
```

El origen donde publiques el front debe estar en `CORS_ORIGINS` del backend.

Cada push a `main` ejecuta el build en GitHub Actions (`.github/workflows/build.yml`) y deja `dist/`
como artefacto: súbelo tal cual a Hostinger.

## Estructura

```
src/
├── config/        # constants.js (reglas del backend), hosts.js y params.js (URL del API)
├── api/client.js  # cliente REST con el contrato real + URL del WebSocket
├── utils/         # format, input (sanitizadores), normalize (adaptadores), loyalty (+ pruebas)
├── hooks/         # useCharge (flujo de cobro), useOrders, useCoupons, useNegocio, WebSocket...
├── context/       # AppContext: estado compartido
├── components/    # Nav, Toasts, OrderModal, DevPanel, Ui, Icons, PageHeader
├── screens/       # Cobrar, Pagos en vivo, Clientes, Lealtad, Auditoría
├── styles/        # variables, base, layout, components, flow, lists, overlays, utilities, responsive
├── App.jsx
└── main.jsx
```

`npm test` corre las pruebas de validación y adaptadores (`node --test`).

## Límites conocidos (el backend no se toca)

- Sin autenticación: cualquiera con la URL puede usar el panel. Requiere cambio de backend; el plan con JWT está en [docs/JWT.md](docs/JWT.md) (documentado, no implementado).
- No existe listado de clientes: "Listado de clientes" se arma con los últimos 100 cobros.
- El nombre de un cliente ya registrado no se puede cambiar desde cobro.
