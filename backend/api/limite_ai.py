"""Limite pentru extracția AI live pe serverul public (proprietar C). Date FICTIVE.

Un text NOU (fără cache) are voie la API-ul Claude doar dacă: lungime <= AI_LIVE_MAX_CARACTERE (3000),
max AI_LIVE_PE_ORA_IP (5) apeluri/oră per IP, max AI_LIVE_PE_ZI (50) apeluri/zi UTC în total.
Cache hit-urile nu trec pe aici. Contoarele sunt în memorie (se resetează la repornire).
"""
from __future__ import annotations

import os
import threading
import time
from collections import defaultdict, deque
from datetime import datetime, timezone

from backend.extract.extract import CacheMiss

_lock = threading.Lock()
_pe_ip: dict[str, deque] = defaultdict(deque)   # IP -> momentele apelurilor din ultima oră
_zi = {"data": "", "n": 0}


class Refuz(CacheMiss):
    """Limita a refuzat apelul API; `motiv` ajunge în pasul de extracție (cade pe regex)."""
    def __init__(self, motiv: str):
        super().__init__(motiv)
        self.motiv = motiv


def _int(nume: str, implicit: int) -> int:
    try:
        return int(os.environ.get(nume, implicit))
    except ValueError:
        return implicit


def ip_client(request) -> str:
    """IP-ul clientului: CF-Connecting-IP / True-Client-IP, apoi primul din X-Forwarded-For, apoi socketul.

    shortcut: header-ele se pot falsifica; plafonul zilnic global e protecția reală, nu limita pe IP.
    """
    h = request.headers
    for nume in ("cf-connecting-ip", "true-client-ip"):
        if h.get(nume):
            return h[nume].strip()
    if h.get("x-forwarded-for"):
        return h["x-forwarded-for"].split(",")[0].strip()
    return request.client.host if request.client else "necunoscut"


def poarta(ip: str | None, text: str) -> None:
    """Apelată pentru un text fără cache, fără Claude Code. Ridică `Refuz` (-> regex) sau consumă o unitate.

    Dacă EXTRACT_ALLOW_API != 1 nu face nimic (extract ridică singur CacheMiss).
    """
    if os.environ.get("EXTRACT_ALLOW_API") != "1":
        return
    from backend.api import sources
    if not sources._are_cheie():
        raise Refuz("text nou, fără cache: extracție simplificată (regex)")
    atins = "limita AI live atinsă, extracție simplificată (regex)"
    if len(text) > _int("AI_LIVE_MAX_CARACTERE", 3000):
        raise Refuz("text prea lung pentru AI live, extracție simplificată (regex)")
    ip = ip or "necunoscut"
    acum = time.time()
    azi = datetime.now(timezone.utc).date().isoformat()
    with _lock:
        if _zi["data"] != azi:
            _zi.update(data=azi, n=0)
        ore = _pe_ip[ip]
        while ore and acum - ore[0] > 3600:
            ore.popleft()
        if _zi["n"] >= _int("AI_LIVE_PE_ZI", 50) or len(ore) >= _int("AI_LIVE_PE_ORA_IP", 5):
            raise Refuz(atins)
        ore.append(acum)
        _zi["n"] += 1
        for k in [k for k, v in _pe_ip.items() if not v]:   # nu lăsa IP-uri goale să crească dicționarul
            del _pe_ip[k]


def reset() -> None:
    """Golește contoarele (teste)."""
    with _lock:
        _pe_ip.clear()
        _zi.update(data="", n=0)
