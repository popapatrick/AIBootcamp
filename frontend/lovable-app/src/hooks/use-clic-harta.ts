import { useEffect, useRef, useState } from "react";
import { getApiBase } from "@/lib/retea";
import { trimiteRaport, type Loc, type OverlaySpec, type OverlayHandlers } from "@/lib/actiuni";
import type { Obiect } from "@/lib/rapoarte";

/** Legătura panourilor de acțiune cu harta (setată de pagina principală). */
export type HartaApi = {
  setOverlay: (s: OverlaySpec | null, h?: OverlayHandlers) => void;
  setClic: (h: ((l: Loc) => void) | null) => void;
};

/** Mod clic pe hartă: înregistrează handlerul cât timp e activ; Esc = anulează. */
export function useClicHarta(harta: HartaApi, activ: boolean, onLoc: (l: Loc) => void, onAnuleaza: () => void) {
  const cb = useRef(onLoc); cb.current = onLoc;
  const esc = useRef(onAnuleaza); esc.current = onAnuleaza;
  useEffect(() => {
    if (!activ) return;
    harta.setClic((l) => cb.current(l));
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") esc.current(); };
    window.addEventListener("keydown", key);
    return () => { harta.setClic(null); window.removeEventListener("keydown", key); };
  }, [activ, harta]);
}

export function useTrimitereRaport() {
  const [load, setLoad] = useState(false);
  const [err, setErr] = useState<{ mesaj: string; detaliu?: string | undefined } | null>(null);
  const [rez, setRez] = useState<Obiect | null>(null);
  const trimite = async (corp: Record<string, unknown>) => {
    if (load) return null;
    setLoad(true); setErr(null); setRez(null);
    try {
      const r = await trimiteRaport(getApiBase(), corp);
      if (!r.ok) { setErr({ mesaj: r.mesaj, detaliu: r.detaliu }); return null; }
      setRez(r.rezultat); return r.rezultat;
    } finally { setLoad(false); }
  };
  return { load, err, rez, trimite };
}
