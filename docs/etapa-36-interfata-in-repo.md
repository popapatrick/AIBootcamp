# Etapa 36: interfața Lovable în repo, servită la /app/ (și pe Render)

Date FICTIVE. Plan: `docs/plan-claudiu-interfata-in-repo.md` (inclusiv „Extindere ... Render”).

## Ce face
- Codul interfeței Lovable (export commit `9d443d639045de0d893e5e4e3f501a705457d98b`, cu P7) e în `frontend/lovable-app/`. Build-ul static e în `frontend/lovable-app/dist/` (~1,2 MB), comis, deci cine clonează nu are nevoie de Node.
- FastAPI (`backend/api/main.py`) servește build-ul la `/app/`, cu fallback SPA (rute ca `/app/harta`) și redirect `/` -> `/app/`. Director suprascriptibil cu `APP_UI_DIST`. Interfața și API-ul sunt pe același origin: fără CORS, fără tunel, fără cheie.
- `render.yaml` (rădăcină) descrie serviciul Render (Python, plan gratuit, fără variabile secrete). Link public permanent: `https://<serviciu>.onrender.com/app/`.
- Planul B (`/ui/`) rămâne ca rezervă.

## Cum se verifică
```bash
bash scripts/verifica_tot.sh        # așteptat: TOT VERDE (include backend/api/smoke_app_ui.py)
bash scripts/demo_local.sh          # pornește serverul; deschide http://localhost:8000/app/
curl -sI http://localhost:8000/app/        # 200, text/html
curl -sI http://localhost:8000/app/harta   # 200, text/html (fallback SPA)
curl -sI http://localhost:8000/app/assets/<un fișier din frontend/lovable-app/dist/assets/>   # 200
```
În browser: pagina de start cu exemplele încărcate din API (fără `?api=`); `/app/harta` arată harta, timeline-ul și eticheta „AI (cache)”.

## Re-export după un prompt Lovable nou
1. Proiect Lovable `fd19026a-1ce3-4de6-8f4d-355c351e028a`: `list_files` + `read_file` pe commitul nou, peste `frontend/lovable-app/src` etc. Binarele (jpg intro, favicon) nu se exportă cu `read_file`: se descarcă din site-ul publicat `retea-jt-demo.lovable.app`.
2. Păstrează modificările locale (vezi `frontend/lovable-app/README.md`): `vite.config.spa.ts`, scriptul `build:spa`, `.gitignore` fără `dist`.
3. `cd frontend/lovable-app && npm install && npm run build:spa` (= `VITE_BASE=/app/ vite build -c vite.config.spa.ts`, `_shell.html` -> `dist/index.html`). Opțional `npx vitest run` (212 teste).
4. Comite `dist/` odată cu sursa; `bash scripts/verifica_tot.sh`; push.

## Deploy pe Render (o singură dată, de om)
render.com -> New -> Blueprint -> Public Git Repository `https://github.com/popapatrick/AIBootcamp` -> Apply. După un push nou: dacă nu se redeployează singur, Manual Deploy -> Deploy latest commit.

## Decizii
- Ordinea adresei API în interfață: `?api=` > Setări (în sesiune) > bază ≠ `/` (build `/app/`) => `window.location.origin` > `localhost:8000` > valoarea salvată.
- `dist/` comis, ca să nu fie nevoie de Node la clonare sau pe Render.
- Fără schimbări în motor, cache sau contracte; `logic-v2` rămâne valabil.

## Limite
- Render gratuit adoarme după ~15 min fără vizite; prima deschidere ia ~30–60 s.
- Modelul din memorie e comun tuturor vizitatorilor („Resetează demo” îl curăță); fișierele scrise la rulare se pierd la repornire.
- Pe Render nu există `claude` CLI și nici cheie: texte din cache = „AI (cache)”, texte noi = „Regex (simplificat)”.
- Eroare React #418 în consolă (nepotrivire de hidratare a shell-ului SPA): inofensivă vizual.
- Copia din repo trebuie re-exportată manual după fiecare prompt Lovable; site-ul public Lovable nu e republicat cu P7.

## Ce trebuie să știe ceilalți
- Victor: doar `git pull`; `demo_local.sh`, `README.md` rădăcină și `verifica_tot.sh` sunt actualizate conform extinderii.
- Nimeni nu pune în repo URL-uri de tunel, chei, `.env`, `node_modules`.
