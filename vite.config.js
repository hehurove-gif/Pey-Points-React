import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// El puerto 5173 ya está permitido en CORS_ORIGINS del backend (.env.production.example).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
});
