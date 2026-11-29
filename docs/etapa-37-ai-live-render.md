# Etapa 37: AI live pe serverul Render (cu limite)

Decizia omului (Claudiu) înlocuiește regula „fără cheie API” DOAR pentru serverul public Render
(https://ppc-gis-autosync.onrender.com). Local, fără cheie, nimic nu se schimbă (cache + regex, sau Claude Code headless).

## Ce face
Text NOU (fără intrare în `data/cache/`) trimis la `POST /rapoarte` e standardizat live cu Claude Haiku prin API
(`backend/extract/extract.py::_call_api`), apoi scris în cache pe disc și întors ca `metoda_cod = ai_api`.
Cache hit rămâne `ai_cache` și nu consumă nimic. Orice refuz sau eroare cade pe regex (200, nu 500), cu `pasi[extractie].motiv`.
Geocodarea AI a străzilor rămâne doar CLI/cache; nu folosește API-ul.

## Limite (`backend/api/limite_ai.py`, env, în memorie)
| Env | Implicit | Sens |
|---|---|---|
| `AI_LIVE_MAX_CARACTERE` | 3000 | lungime maximă text |
| `AI_LIVE_PE_ORA_IP` | 5 | apeluri noi/oră per IP |
| `AI_LIVE_PE_ZI` | 50 | apeluri noi/zi UTC, total |

Se numără apelurile API încercate (și cele eșuate), nu cache hit-urile. IP: `CF-Connecting-IP`, `True-Client-IP`,
primul din `X-Forwarded-For`, altfel socketul.

## Cum se pune cheia
Render dashboard -> serviciul `ppc-gis-autosync` -> Environment -> `ANTHROPIC_API_KEY` (în `render.yaml` e `sync: false`, fără valoare).
Recomandat: cheie separată, într-un workspace Anthropic cu spend limit mic (ex. 5 $), ștearsă/rotită după demo.
Niciodată în repo, `.env` commit-at, chat sau loguri. `/health` expune doar textul modului (`mod.extractie`), niciodată cheia.
Modul: „AI live (Haiku), cu limite” când `EXTRACT_ALLOW_API=1` și cheia există; altfel „cache + regex (fără AI live)”.

## Cum se verifică
`.venv/bin/python -m backend.api.smoke_limite_ai` -> `smoke_limite_ai OK` (mock, cheie falsă, cache temporar; acoperă
ai_api, ai_cache, 5/oră/IP, plafon zilnic, text lung, excepție API, fără cheie). Inclus în `scripts/verifica_tot.sh`.
Pe Render, după deploy: `GET /health` -> `mod.extractie` = „AI live (Haiku), cu limite”; un text nou -> `extractie_cod` / `metoda_cod` = `ai_api`.

## Limite cunoscute
- Contoarele sunt în memorie: se resetează la repornire (planul free adoarme serviciul).
- Header-ele de IP se pot falsifica; plafonul zilnic global e protecția reală.
- Cache-ul scris pe disc Render e efemer (se pierde la redeploy).
- Fără schimbare de contract: motivul refuzului e în `pasi[extractie].motiv`.
