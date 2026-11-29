// Build static SPA (fără Node la rulare) pentru servirea din FastAPI sub /app/.
// Folosire: VITE_BASE=/app/ npm run build:spa  (rezultat: .output/public cu index.html)
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: { base: process.env["VITE_BASE"] || "/" },
  tanstackStart: {
    server: { entry: "server" },
    spa: { enabled: true },
  },
});
