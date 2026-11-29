# A grid model that keeps itself up to date (prototip PPC, Challenge 2)

Prototip pentru hackathon: un model de rețea electrică JT care se actualizează singur din rapoarte de echipă, apeluri și rețeaua GIS de start. Fiecare intrare trece prin același scor și aceleași ponderi (`contracts/weights.yaml`); ce e sigur se aplică, ce e nesigur rămâne o predicție vizibilă, cu scor și jurnal „de ce". **Toate datele sunt FICTIVE** (rețea demonstrativă).

## Rulează demo-ul local

Cerințe: macOS sau Linux, `python3` >= 3.10, `git`. Fără tunel, fără cheie API, fără cont Claude.

```bash
git clone https://github.com/popapatrick/AIBootcamp.git
cd AIBootcamp
bash scripts/demo_local.sh
```

Scriptul creează `.venv`, instalează `requirements.txt`, pornește API-ul pe `127.0.0.1:8000` și deschide <http://localhost:8000/ui/> (alt port: `PORT=8010 bash scripts/demo_local.sh`). Ctrl+C oprește serverul.

## Ce vezi și ce poți face

- Harta rețelei de start și a elementelor adăugate de model, colorate pe 4 benzi de acuratețe.
- Timeline cu evenimentele (rapoarte, apeluri, tracking echipe), cu jurnal și „de ce".
- Trimiți rapoarte (Mentenanță, Investiții, Racordări) și vezi cum se aplică sau rămân predicții; căutare pe stradă cu indicii parțiale.
- Tracking echipe (prin API, `/tracking/*`): ture simulate, stâlpi confirmați sau presupuși.
- Exemple gata de trimis: `GET /exemple?sursa=mentenanta`; texte de demo în `docs/demo-texte-live.md`.

## Ce merge fără cheie și ce nu

- Merge: tot motorul, API-ul și UI-ul Plan B. Extracția textelor de demo vine din cache-ul `data/cache/`; pentru texte noi cade pe un stub regex („Regex (simplificat)"), mai puțin precis decât extracția cu AI.
- Nu merge: interfața Lovable publică, care cere un API accesibil prin HTTPS/tunel (vezi `frontend/README.md`); standardizarea live cu AI (cere Claude Code autentificat sau o cheie demo).

## Link public (Render)

Interfața (`/app/`) și API-ul rulează din același serviciu FastAPI, pe Render (plan gratuit), la `https://<serviciu>.onrender.com/app/`.

- Deploy (o singură dată): render.com -> New -> Blueprint -> Public Git Repository `https://github.com/popapatrick/AIBootcamp` -> Apply (citește `render.yaml`; fără chei sau variabile secrete).
- După un push nou: Manual Deploy -> Deploy latest commit, dacă nu se redeployează singur.
- Limite: după ~15 min fără vizite serviciul adoarme, prima deschidere durează 30-60 s. Modelul din memorie e comun tuturor vizitatorilor; „Resetează demo" îl curăță. Texte noi = „Regex (simplificat)" (nu există `claude` pe server), textele din cache = AI din cache. Date FICTIVE.

## Verificare

```bash
bash scripts/verifica_tot.sh
```

Rulează toate testele de fum; trebuie să se încheie fără erori.

## Documentație

- `docs/START-AICI.md` – punct de intrare
- `docs/DEMO.md` – scenariul de demo
- `docs/etapa-*.md` – documentația fiecărei etape
- `contracts/interfaces.md` – contractele dintre module
- `CLAUDE.md`, `PLAN-prototip.md` – regulile echipei și planul
