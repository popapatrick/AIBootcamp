# Interfața Lovable (copie în repo)

Export din proiectul Lovable `fd19026a-1ce3-4de6-8f4d-355c351e028a`, commit sursă `9d443d639045de0d893e5e4e3f501a705457d98b` (cu P7). Servită de FastAPI la `/app/`.

Build: `npm install && npm run build:spa` (= `VITE_BASE=/app/ vite build -c vite.config.spa.ts`) -> `dist/`, comis în repo.

Modificări locale față de export: `vite.config.spa.ts` (mod SPA TanStack Start), scriptul `build:spa` din `package.json`, `.gitignore` fără `dist`. Binarele (jpg intro, favicon) luate din site-ul publicat.

Detalii și re-export: `docs/etapa-36-interfata-in-repo.md`.
