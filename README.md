# Pey Points React

Front en React de [peypoints-backend](https://github.com/Ander8aq/peypoints-backend), migrado desde
`app/static/dev_console.html` (un solo HTML de 687 líneas). El backend no se modifica.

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
├── config/params.js     # parámetros: URL base, presets de lealtad, catálogos de estados y clientes semilla
├── api/client.js        # apiFetch y URL del WebSocket
├── hooks/               # lógica: WebSocket, órdenes, cliente, catálogo, config del negocio
├── components/          # piezas de la página (una por bloque de la consola)
├── styles/              # variables, base y componentes (antes un <style> de 150 líneas)
├── App.jsx              # ensamblado
└── main.jsx
```
