import { useCallback, useEffect, useRef, useState } from "react";
import { actiuneApi, avanseazaTracking, corpGenerare, durataTracking, listeTure, turaAplicata, type TrackingHarta } from "@/lib/tracking";
import { type Obiect } from "@/lib/rapoarte";
import type { Echipa } from "@/lib/standardizare";

export function useTracking(base: string, data: string, onAplicat: (r: Obiect) => Promise<void>) {
  const [echipa, setEchipa] = useState<Echipa>("mentenanta");
  const [seed, setSeed] = useState("");
  const [ture, setTure] = useState<Obiect[]>([]);
  const [tura, setTura] = useState<Obiect | null>(null);
  const [rezultat, setRezultat] = useState<Obiect | null>(null);
  const [secunde, setSecunde] = useState(0);
  const [running, setRunning] = useState(false);
  const [viteza, setViteza] = useState(60);
  const [busy, setBusy] = useState<"generare" | "aplicare" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [key, setKey] = useState(0);
  const request = useRef<AbortController | null>(null);
  const duration = tura ? durataTracking(tura, rezultat) : 0;
  const completed = tura != null && secunde >= duration;
  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (!base) return;
    try { const list = await listeTure(base, signal); if (!signal?.aborted) setTure(list); }
    catch (e) { if (!signal?.aborted) setError(e instanceof Error ? e.message : "Nu s-au putut încărca turele"); }
  }, [base]);
  useEffect(() => { setRunning(false); setTura(null); setRezultat(null); setSecunde(0); setTure([]); setError(null); request.current?.abort(); setBusy(null); }, [base]);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (!running || !tura || completed) { if (completed) setRunning(false); return; }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let previous = performance.now(), clock = secunde;
    const timer = setInterval(() => {
      const now = performance.now(), delta = now - previous; previous = now;
      clock = Math.min(duration, clock + Math.max(0, delta) / 1000 * viteza);
      setSecunde((s) => {
        if (!reduce) return clock;
        const next = avanseazaTracking(s, delta, viteza, duration, true, rezultat);
        return clock >= next ? next : s;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [running, completed, tura, viteza, duration, rezultat]);
  const select = (tour: Obiect) => {
    if (busy) return;
    setRunning(false); setTura(tour); setRezultat(Array.isArray(tour["tracking"]) ? tour : null); setSecunde(0); setError(null); setKey((k) => k + 1);
  };
  const genereaza = async () => {
    if (busy || !base) return;
    request.current?.abort(); const controller = new AbortController(); request.current = controller;
    setBusy("generare"); setError(null); setRunning(false);
    const result = await actiuneApi(base, "/tracking/genereaza", corpGenerare(echipa, seed, data), controller.signal);
    if (controller.signal.aborted) return;
    if (result.ok) {
      setTura(result.rezultat); setRezultat(null); setSecunde(0); setKey((k) => k + 1);
      await refresh(controller.signal);
      if (!controller.signal.aborted) setTure((rows) => [result.rezultat, ...rows.filter((r) => r["tura_id"] !== result.rezultat["tura_id"])]);
    } else setError(`Nu s-a putut genera tura · ${result.mesaj}`);
    if (!controller.signal.aborted) setBusy(null);
  };
  const aplica = async () => {
    if (busy || !tura || tura["tura_id"] == null || !completed || turaAplicata(tura)) return;
    request.current?.abort(); const controller = new AbortController(); request.current = controller;
    setBusy("aplicare"); setError(null); setRunning(false);
    const result = await actiuneApi(base, "/tracking/aplica", { tura_id: tura["tura_id"] }, controller.signal);
    if (controller.signal.aborted) return;
    if (result.ok) {
      const r = { ...result.rezultat, echipa_eticheta: result.rezultat["echipa_eticheta"] ?? tura["echipa_eticheta"] };
      setRezultat(r); setTura((t) => t ? { ...t, aplicata: true } : t);
      setTure((rows) => rows.map((t) => t["tura_id"] === tura["tura_id"] ? { ...t, aplicata: true } : t));
      setSecunde(durataTracking(tura, r));
      await onAplicat(r);
      if (controller.signal.aborted) return;
      await refresh(controller.signal);
    } else setError(`Nu s-a putut aplica tura · ${result.mesaj}`);
    if (!controller.signal.aborted) setBusy(null);
  };
  const harta: TrackingHarta | null = tura ? { tura, rezultat, secunde, key } : null;
  return { echipa, setEchipa, seed, setSeed, ture, tura, rezultat, secunde, running, viteza, setViteza, busy, error, completed, duration, refresh, select, genereaza, aplica, harta,
    porneste: () => setRunning(true), pauza: () => setRunning(false), dinNou: () => { setRunning(false); setSecunde(0); setKey((k) => k + 1); },
    sfarsit: () => { setRunning(false); setSecunde(duration); }, };
}
export type TrackingController = ReturnType<typeof useTracking>;
