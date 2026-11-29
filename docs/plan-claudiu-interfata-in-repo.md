# Plan pentru Claudiu (C): interfața Lovable în repo, demo dintr-un clone

Cerere Victor, 29 nov. 2026. Date FICTIVE. Acest plan ține loc de aprobare pentru promptul P7 de mai jos (buget ~2–3 credite).

## Scop
Oricine face `git clone https://github.com/popapatrick/AIBootcamp.git` și rulează `bash scripts/demo_local.sh` trebuie să vadă **ultima interfață** (cea publicată pe `retea-jt-demo.lovable.app`): pagina de start cu 4 carduri, cele 3 butoane de echipă, „Ce a înțeles AI-ul”, introducerea de rapoarte, Tracking echipe, Verificat de om, Șterge.
Totul local, **fără tunel, fără cheie API, fără Node instalat** la cel care clonează.

Acum cine clonează vede doar Planul B (`/ui/`), pentru că codul interfeței e doar în Lovable, pe contul tău. De pe contul lui Victor, Lovable răspunde `project_not_found`.

## Extindere (Claudiu, 29 nov. 2026): link public permanent pe Render
Decizie Claudiu (C), cu acordul omului: pe lângă demo-ul dintr-un clone, prototipul trebuie să meargă **oricând, pentru oricine are linkul, fără laptopurile noastre și fără tunel**.
- Același FastAPI (API + interfața la `/app/`) rulează pe **Render.com** (plan gratuit, Python, fără Docker), din repo-ul public, cu `render.yaml` în rădăcină. Link unic: `https://<serviciu>.onrender.com/app/`.
- Regula adresei API din P7 devine generală: când interfața e construită pentru `/app/` (`import.meta.env.BASE_URL !== "/"`), folosește `window.location.origin`, pe orice host (localhost sau Render). Build-ul Lovable (baza `/`) rămâne ca acum.
- Pe server nu există `claude` CLI și nici cheie: textele din cache merg instant (AI cache), textele noi cad pe rezerva „Regex (simplificat)”. Acceptat pentru linkul public.
- Limite cunoscute: planul gratuit oprește serviciul după ~15 min fără vizite (prima deschidere ~30–60 s); modelul din memorie e comun tuturor vizitatorilor („Resetează demo” îl curăță); fișierele scrise la rulare se pierd la repornire.
- Contul Render îl face omul (o singură dată): New → Blueprint → URL-ul repo-ului public → Apply. Fără chei sau variabile secrete.
- Fișierele noi din rădăcină (`render.yaml`) și eventualele ajustări în `scripts/demo_local.sh`/`README.md` le poate face Claudiu, anunțate în `board/Claudiu.md` cu `@Victor`.
- Pașii de mai jos rămân valabili; cei care se contrazic cu această extindere sunt înlocuiți de ea. Pasul 9 (nou): deploy Render + test din fereastră privată cu linkul public.

## Arhitectura aleasă (ca să nu fie ambiguitate)
- Codul sursă Lovable stă în `frontend/lovable-app/`.
- Build-ul (`frontend/lovable-app/dist/`) se comite în repo, ca să nu fie nevoie de Node.
- FastAPI servește build-ul la **`http://localhost:8000/app/`**. Interfața și API-ul sunt pe același origin, deci nu există probleme de CORS, mixed content sau tunel.
- Site-ul public Lovable rămâne cum e (`?api=<tunel>`).

## Reguli
- Fără schimbări în motor (`backend/engine/`), cache (`data/cache/`) sau contracte. Tag-ul `logic-v2` rămâne valabil.
- În repo nu intră URL-uri de tunel (`trycloudflare`), chei, `.env`, `node_modules`.
- Scrii doar în folderele tale (`frontend/`, `backend/api/`). `scripts/demo_local.sh` și `README.md` din rădăcină le actualizează Victor după push-ul tău (pasul 8).

## Pași

### 0. Pregătire
```bash
git pull --rebase origin main
```
Serverul de demo de pe laptopul tău poate rămâne pornit; lucrezi pe alt port la teste (ex. 8030).

### 1. Promptul P7 în Lovable (o singură trimitere)
Îl faci în Lovable, nu doar în copia locală, ca la următorul export să nu se piardă. Text:

> NU SCHIMBA nimic vizual sau de comportament în afară de următoarele două puncte.
> 1. **Adresa API.** Ordinea de alegere: (a) parametrul `?api=` din URL, dacă există; (b) dacă `window.location.hostname` este `localhost` sau `127.0.0.1`: dacă pagina e servită sub calea `/app/`, folosește `window.location.origin`; altfel `http://localhost:8000`. Pe localhost ignoră valoarea salvată în localStorage. (c) altfel, valoarea din Setări / localStorage, ca acum. Butonul „Setări” rămâne și poate suprascrie manual.
> 2. **Calea de bază configurabilă.** În `vite.config` setează `base: process.env.VITE_BASE || "/"`, iar routerul să folosească `basename={import.meta.env.BASE_URL}` (fără bară finală dublă). Toate linkurile interne și resursele (pictograme Leaflet, imagini) să funcționeze și sub `/app/`. Publicarea pe Lovable rămâne cu baza `/`.
> Adaugă teste pentru alegerea adresei API (cele 3 cazuri).

După aplicare: verifică preview-ul cu `?api=<tunel>` și republică site-ul public (Publish), ca să rămână identic cu codul din repo.

### 2. Scoate codul din Lovable
Una dintre variante:
- **A. GitHub din Lovable:** în editor → GitHub → Connect, creezi un repo pe contul tău; îl clonezi într-un folder temporar și copiezi conținutul în `frontend/lovable-app/` (fără `.git`).
- **B. Claude Code cu conectorul Lovable** pe laptopul tău: `list_files` + `read_file` pe proiectul `fd19026a-1ce3-4de6-8f4d-355c351e028a`, la commit-ul de după P7; scrii fișierele în `frontend/lovable-app/`.

Notează în `frontend/README.md` commit-ul Lovable din care ai exportat.

### 3. Verificări de curățenie
```bash
grep -rn "trycloudflare" frontend/lovable-app --exclude-dir=node_modules     # trebuie gol
grep -rniE "sk-[a-z0-9]|api[_-]?key\s*[:=]" frontend/lovable-app --exclude-dir=node_modules   # trebuie gol
```
Adaugă în `frontend/lovable-app/.gitignore`: `node_modules/`, `.env*`. **Nu** ignora `dist/`.

### 4. Build pentru `/app/`
```bash
cd frontend/lovable-app
npm ci
VITE_BASE=/app/ npm run build
npm test            # dacă proiectul are teste (Lovable a raportat 206 teste verzi)
```
Verifică că `dist/index.html` referă resursele cu `/app/assets/...`. Mărimea lui `dist/` să fie rezonabilă (sub ~5 MB).

### 5. Servire din FastAPI (`backend/api/`)
În `backend/api/main.py`, **doar dacă** există `frontend/lovable-app/dist/index.html`:
- fișierele statice din `dist/` servite la `/app/...`;
- fallback SPA: orice `/app/<ruta>` care nu e fișier (ex. `/app/harta`) întoarce `dist/index.html`;
- `/app` fără bară → redirect la `/app/`.
Nu atinge rutele existente ale API-ului și nici `/ui/` (Planul B rămâne rezervă).

Test de fum nou (ex. `backend/api/smoke_app_ui.py`): `/app/` = 200 cu HTML, `/app/harta` = 200 cu același HTML, un fișier din `/app/assets/` = 200, `/health` neschimbat. Spune-i lui Victor să-l adauge în `scripts/verifica_tot.sh` (sau scrie-l la `@Victor` în board).

### 6. Test dintr-un clone curat (obligatoriu)
```bash
git clone <repo-ul tău local> /tmp/clone-test && cd /tmp/clone-test
PORT=8030 bash scripts/demo_local.sh
```
Deschide `http://localhost:8030/app/`, **fără `?api=`**, într-o fereastră privată (fără localStorage vechi). Bifează:
- [ ] pagina de start cu cele 4 carduri; „Vezi pe hartă” la fiecare merge;
- [ ] harta colorată, legenda, timeline-ul cu evenimente, data afișată;
- [ ] raport nou din Mentenanță (exemplu din listă) → apare în timeline, „Ce a înțeles AI-ul” completat, eticheta „AI (cache)”;
- [ ] tab Tracking: generează tură, aplică;
- [ ] Identificare → „Marchează verificat de om” și „Șterge” pe un element adăugat de sistem;
- [ ] „Resetează demo”;
- [ ] consola fără erori; nicio cerere către `trycloudflare` sau alt domeniu în afară de tile-urile OSM.

Notă: până actualizează Victor scriptul (pasul 8), `demo_local.sh` deschide singur `/ui/`; deschizi manual `/app/`.

### 7. Documentație și push
- `docs/etapa-36-interfata-in-repo.md`: ce face, cum se verifică (comenzile de mai sus și rezultatul așteptat), decizii (servire la `/app/`, `dist/` comis, ordinea adresei API), limite (copia din repo trebuie re-exportată după fiecare prompt Lovable nou), ce trebuie să știe ceilalți.
- `frontend/README.md`: secțiune „Interfața în repo” (cum se re-exportă și se reconstruiește).
- `bash scripts/verifica_tot.sh` → TOT VERDE, apoi push cu prefix `[C]` și intrare în `board/Claudiu.md` cu `@Victor`.

### 8. După push-ul tău (Victor)
Victor actualizează `scripts/demo_local.sh` să deschidă `/app/` (cu `/ui/` ca rezervă dacă lipsește `dist/`), `README.md` din rădăcină și adaugă testul de fum în `verifica_tot.sh`, apoi retestează dintr-un clone curat.

## Criterii de „gata”
1. Dintr-un clone curat, fără Node, fără tunel, fără cheie: `bash scripts/demo_local.sh` → interfața nouă la `/app/`, cu introducere de rapoarte funcțională.
2. Site-ul public Lovable funcționează la fel ca înainte cu `?api=<tunel>`.
3. `verifica_tot.sh` TOT VERDE; motorul și cache-ul neschimbate.
4. Documentația de la pasul 7 există.

## Dacă te blochezi
Dacă un pas nu merge după 2 încercări (ex. Lovable nu acceptă `base` configurabil, sau rutarea sub `/app/` se strică), scrie în `board/Claudiu.md` cu `@Victor` ce ai încercat și eroarea. Rezervă acceptabilă: servire la rădăcina unui port separat (ex. `python -m http.server` pe `dist/` construit cu baza `/`, plus `?api=http://localhost:8000`), anunțată înainte.
