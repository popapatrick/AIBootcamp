# ppc-gis-autosync

Live demo: <https://ppc-gis-autosync.onrender.com/app/>
(it runs on free hosting, so if nobody has opened it for a while the first load takes 30 to 60 seconds)

![The network map after three months of simulated field reports](docs/img/map.jpg)

## The problem

A distribution operator's GIS map of its low-voltage network drifts away from what is actually on the ground. PPC runs about 80,000 km of low-voltage lines and receives more than 2,000 new connection requests a month, and every change is still copied into the GIS by hand. Crews replace poles, add service connections and reroute cables, and the paperwork that should update the map arrives late, comes in a different format from each team, or is never filed. The people who most need the map are field crews heading to a fault, and they can't tell which parts of it are still right.

The PPC mentors we talked to during the hackathon told us what shaped the design. Reports follow no standard for location: a crew may write coordinates, a cadastral parcel, a street and number, or just "at the corner". Maintenance, investment and new connections keep their data in separate systems, and that dependency between departments is one of the biggest problems. Starting next year every field crew will file reports on a tablet, which makes an automated pipeline realistic. They also wanted the solution to run outside the existing process, so crews keep working the way they do now.

## What we built

The prototype treats everything that happens in the field as evidence about the network. That includes maintenance work orders, investment reports, new connection requests, customer phone calls and the GPS track of a crew's tablet. From that evidence it keeps a network model that updates itself, with an accuracy score on every element.

1. A report in free Romanian text, such as a work order pasted from Word or a few lines typed by a crew, becomes a structured event. Claude Haiku does the extraction against a fixed JSON schema. This is the only step that uses AI.
2. The event is matched to the network by element ID when there is one, otherwise by coordinates, otherwise by searching along the named street with whatever partial hint the text gives ("near no. 15", "between 10 and 20", "end of the street"). When the text has no location hint at all, nothing gets placed.
3. Every input and every prediction goes through the same scoring rules and the same weights file ([`contracts/weights.yaml`](contracts/weights.yaml)). A customer call is simply one more input, with a low weight.
4. If nothing exists at that spot, the element is added. If something exists and the evidence is strong enough, the change is applied. If the evidence is weak, the change shows up as a dashed prediction with its score and stays unapplied. Predicted cable routes follow the street graph from OpenStreetMap, so a missing cable is drawn along the road where it would really run.
5. Every change goes into a log with the reason behind it and the report it came from. The timeline lets you scroll through three months of simulated events and watch the map change.

Each element is colored by its score: green from 0.80, yellow from 0.60, orange from 0.40, red below that. The original GIS network starts green. Elements added from reports are capped by how they were located: 0.85 when the report gave coordinates, down to 0.40 when the location was inferred from the map. A person who has been on site can mark any element as verified, which sets it to 1.0, or delete an element the system added.

![A report opened in the timeline: the original text, and the fields the AI extracted from it](docs/img/map-ai-panel.jpg)

All data is fictional: the network, the reports, the customers and the addresses. The starting network is a dummy dataset PPC provided for the hackathon, covering a few streets just south of Bucharest; the reports and calls are ones we wrote.

### What we ruled out

We first looked at mapping the network from satellite images. At 10 m per pixel, a pole about 30 cm wide is a small fraction of a single pixel, many cables run underground, poles hide under trees, and on the day we checked, Bucharest was under clouds. Detecting poles in Google Street View would break Google's terms of use, and Mapillary has too few photos of these streets. Aerial or drone images could still become one more input, scored like any other.

### How the AI step runs

During the hackathon we ran the server on one of our laptops, logged in to Claude Code, and exposed it through a tunnel, so new reports went to Claude Haiku live without an API key. That setup only works while one of us keeps the laptop and the tunnel running. Anyone who clones the repo and has Claude Code logged in on their machine also gets live AI locally.

The public demo runs without an API key, so keeping it online costs nothing. The example reports were extracted by Haiku ahead of time and are served from the cache, so they show the real AI result. A report you write yourself on the site goes through the regex extractor instead, labelled "Regex (simplificat)", which is less accurate than the model.

## The hackathon

We built this on 14 and 15 November 2026 at the Innovation Labs AI Bootcamp, organized together with LSAC at the Faculty of Automatic Control and Computers (PRECIS building, Politehnica Bucharest). PPC set the challenge "A grid model that keeps itself up to date", and we had 24 hours to answer it. The project took 2nd place. The [pitch deck](https://claude.ai/artifact/EtE3z5nSFQvxN3HK7ukCVV) we presented is in Romanian.

### Team

- Patrick Popa ([@popapatrick](https://github.com/popapatrick)): dummy data and AI extraction
- Victor Grigore ([@KaiLess7143](https://github.com/KaiLess7143)): the engine (matching, scoring, decisions, OpenStreetMap routing)
- Claudiu Clenci ([@clenci21](https://github.com/clenci21)): the API and the web interface

### How we worked

Each of us ran our own Claude Code agent on our own laptop, with a written role and a set of folders that only that agent could write to. The agents coordinated through git: small commits pushed straight to `main`, a shared [`contracts/`](contracts/) folder for the interfaces between modules, and one notes file per person in [`board/`](board/) for questions and handoffs. The interface was built in Lovable from grouped prompts we wrote in the repo, then exported back here.

## Run it locally

You need macOS or Linux (on Windows, use WSL), Python 3.10 or newer, and git. You don't need an API key, Node or an account.

```bash
git clone https://github.com/popapatrick/AIBootcamp.git
cd AIBootcamp
bash scripts/demo_local.sh
```

The script creates a virtual environment, installs [`requirements.txt`](requirements.txt), starts the server on port 8000 and opens <http://localhost:8000/app/>. To use another port, run `PORT=8010 bash scripts/demo_local.sh`. Press Ctrl+C to stop it.

The example reports already have their AI extraction stored in [`data/cache/`](data/cache/), so they show the real AI result with no key. A report you write from scratch goes through Claude Code if it is installed and logged in on your machine, otherwise through the regex extractor.

To check that everything works:

```bash
bash scripts/verifica_tot.sh    # runs every smoke test; it should finish with "TOT VERDE"
```

### Deploy your own copy

The repo includes a [`render.yaml`](render.yaml) blueprint. On [Render](https://render.com), choose New → Blueprint, paste this repository's URL and apply. It runs on the free plan and works without any secrets; the `ANTHROPIC_API_KEY` variable is optional, and without it the copy runs the same way as the public demo.

The model lives in memory and everyone who opens the site shares it, so a report one visitor sends is visible to all of them. The "Resetează demo" button on the landing page restores the starting state.

## Repository map

| Path | What's there |
|---|---|
| `backend/engine/` | network graph, matching, scoring, decisions, timeline |
| `backend/extract/`, `backend/geo/` | text-to-event extraction and street geocoding from a local OpenStreetMap cache |
| `backend/racordare/`, `backend/trace/`, `backend/tracking/` | service connection prediction, GPS traces, crew tracking |
| `backend/api/` | FastAPI server; it also serves the interface at `/app/` |
| `frontend/lovable-app/` | interface source (React, TanStack, Leaflet) and the prebuilt `dist/` |
| `contracts/` | event schema, scoring weights and module interfaces |
| `data/` | fictional network, simulated reports and the extraction cache |
| `docs/` | stage-by-stage documentation, in Romanian; start with [`docs/START-AICI.md`](docs/START-AICI.md) |

The interface and the documentation are in Romanian, the language of the crews the tool is meant for.
