"""Smoke test pentru servirea interfeței Lovable la /app/. Rulare: .venv/bin/python -m backend.api.smoke_app_ui

Creează un dist fals într-un director temporar (APP_UI_DIST, citit la import) și verifică static + fallback SPA.
"""
import os
import tempfile
from pathlib import Path

d = Path(tempfile.mkdtemp())
(d / "assets").mkdir()
(d / "index.html").write_text("<!doctype html><title>spa</title>")
(d / "assets" / "x.js").write_text("console.log(1)")
os.environ["APP_UI_DIST"] = str(d)
os.environ.setdefault("EXTRACT_CLI", "0")

from fastapi.testclient import TestClient

from backend.api.main import app

c = TestClient(app)
r = c.get("/app/")
assert r.status_code == 200 and "<title>spa</title>" in r.text and r.headers["cache-control"] == "no-cache", r.headers
for deep in ("/app/harta", "/app/harta/x"):
    r = c.get(deep)
    assert r.status_code == 200 and "<title>spa</title>" in r.text, deep
r = c.get("/app/assets/x.js")
assert r.status_code == 200 and "console.log" in r.text
assert "<title>spa</title>" in c.get("/app/..%2f..%2fREADME.md").text   # nu iese din dist
r = c.get("/app", follow_redirects=False)
assert r.status_code in (302, 307) and r.headers["location"] == "/app/"
r = c.get("/", follow_redirects=False)
assert r.headers["location"] == "/app/"
assert c.get("/health").json()["status"] == "ok"
print("smoke_app_ui OK")
