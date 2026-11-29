"""Smoke: limitele AI live (limite_ai). Rulare: .venv/bin/python -m backend.api.smoke_limite_ai

Mock la `_call_api`, cache într-un director temporar; cheia e falsă și există doar în procesul acesta.
"""
import os
import tempfile
from pathlib import Path

os.environ["EXTRACT_CLI"] = "0"
os.environ.pop("API_EXTRACTIE", None)

from fastapi.testclient import TestClient

from backend.api import limite_ai
from backend.api.main import app
from backend.extract import extract as ex

ex.CACHE_DIR = Path(tempfile.mkdtemp())   # nimic nou în data/cache/
chemari = []


def mock_ok(text, sursa, data):
    chemari.append(text)
    return {"tip": "nod_lipsa", "status": "executat",
            "referinta": {"adresa": "Strada Viilor nr. 9", "coordonate": None, "element_id": None,
                          "id_client": None, "nr_cadastral": None},
            "campuri_lipsa": [], "incredere_extractie": 0.6, "forma_sursa": "text_liber",
            "tip_sursa_pondere": "text_liber", "detalii": {}}


ex._call_api = mock_ok
c = TestClient(app)
IP = {"CF-Connecting-IP": "1.2.3.4"}


def post(text, ip=IP):
    r = c.post("/rapoarte", json={"text": text, "sursa": "mentenanta", "data": "2026-11-15"}, headers=ip)
    assert r.status_code == 200, r.text
    return next(p for p in r.json()["pasi"] if p["nume"] == "extractie")["metoda_cod"]


def nou(cheie=True, zi=None, ora=None):
    limite_ai.reset()
    chemari.clear()
    os.environ["EXTRACT_ALLOW_API"] = "1"
    if cheie:
        os.environ["ANTHROPIC_API_KEY"] = "fals-pentru-test"
    else:
        os.environ.pop("ANTHROPIC_API_KEY", None)
    for k, v in (("AI_LIVE_PE_ZI", zi), ("AI_LIVE_PE_ORA_IP", ora)):
        os.environ.pop(k, None)
        if v:
            os.environ[k] = str(v)


# fără cheie -> regex, mock neapelat (inclusiv când un .env ar da cheie: _are_cheie citește și .env, deci sărim dacă există)
from backend.api import sources
nou(cheie=False)
if not sources._are_cheie():
    assert post("Montat stalp Strada Viilor nr. 9 g") == "regex" and not chemari
nou()
# a, b
assert post("Montat stalp nou Strada Viilor nr. 9 a") == "ai_api" and len(chemari) == 1
assert post("Montat stalp nou Strada Viilor nr. 9 a") == "ai_cache" and len(chemari) == 1
assert limite_ai._zi["n"] == 1
# c: 5 pe oră per IP, al 6-lea regex; alt IP merge
nou()
for i in range(5):
    assert post(f"Stalp nou Strada Viilor nr. {i + 10}") == "ai_api"
assert post("Stalp nou Strada Viilor nr. 99") == "regex" and len(chemari) == 5
assert post("Stalp nou Strada Viilor nr. 98", {"CF-Connecting-IP": "9.9.9.9"}) == "ai_api"
# d: plafon zilnic
nou(zi=2)
assert post("Stalp nou Strada Viilor nr. 31", {"CF-Connecting-IP": "5.5.5.1"}) == "ai_api"
assert post("Stalp nou Strada Viilor nr. 32", {"CF-Connecting-IP": "5.5.5.2"}) == "ai_api"
assert post("Stalp nou Strada Viilor nr. 33", {"CF-Connecting-IP": "5.5.5.3"}) == "regex" and len(chemari) == 2
# e: text lung
nou()
assert post("Stalp nou Strada Viilor nr. 40 " + "x" * 3000) == "regex" and not chemari
# f: excepție la API -> regex, 200
nou()


def mock_pica(text, sursa, data):
    raise RuntimeError("cheie-secreta-nu-in-log")


ex._call_api = mock_pica
assert post("Stalp nou Strada Viilor nr. 50") == "regex"
os.environ.pop("ANTHROPIC_API_KEY", None)
assert "fals-pentru-test" not in c.get("/health").text
print("smoke_limite_ai OK")
