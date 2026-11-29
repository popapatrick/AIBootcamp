import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp, LoaderCircle, Send, Shuffle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getApiBase } from "@/lib/retea";
import { obiect, type Obiect } from "@/lib/rapoarte";
import { corpRaportEchipa, exempleEchipa, numeEchipa, progresRaport, textApi, urmatorulExemplu, type Echipa } from "@/lib/standardizare";
import PrototipBanner from "@/components/PrototipBanner";

const PASI = ["1. Standardizare AI", "2. Potrivire în rețea", "3. Decizie"];
export default function EchipaPanel({ echipa, onInchide, onRezultat }: { echipa: Echipa; onInchide: () => void; onRezultat: (r: Obiect, text: string) => Promise<void> }) {
  const [lista, setLista] = useState<Obiect[]>([]);
  const [index, setIndex] = useState(-1);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(false);
  const [rez, setRez] = useState<Obiect | null>(null);
  const [pas, setPas] = useState(-1);
  const [deschis, setDeschis] = useState(true);
  const request = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    const base = getApiBase();
    void (base ? fetch(`${base}/exemple?sursa=${encodeURIComponent(echipa)}`, { signal: controller.signal }).then(async (r) => r.ok ? exempleEchipa(await r.json()) : []) : Promise.resolve([]))
      .then((list) => { if (!controller.signal.aborted) setLista(list); }).catch(() => { if (!controller.signal.aborted) setLista([]); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => { controller.abort(); request.current?.abort(); if (timer.current) clearInterval(timer.current); };
  }, [echipa]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "Escape") onInchide(); }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [onInchide]);
  const trimite = async () => {
    if (!text.trim() || busy) return;
    const controller = new AbortController(); request.current = controller;
    if (timer.current) clearInterval(timer.current);
    setBusy(true); setErr(false); setRez(null); setPas(0);
    const start = Date.now();
    const cached = lista[index]?.["metoda_eticheta"] === "AI (cache)";
    if (cached) timer.current = setInterval(() => setPas(progresRaport(Date.now() - start, true)), 1000);
    try {
      const base = getApiBase(); if (!base) throw new Error();
      const response = await fetch(`${base}/rapoarte`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpRaportEchipa(text, echipa)), signal: controller.signal });
      if (!response.ok) throw new Error();
      const result = obiect(await response.json());
      if (controller.signal.aborted) return;
      setRez(result);
      if (timer.current) clearInterval(timer.current);
      setPas(3);
      await onRezultat(result, text);
    } catch { if (!controller.signal.aborted) { setErr(true); setPas(-1); } }
    finally { if (timer.current) clearInterval(timer.current); if (!controller.signal.aborted) setBusy(false); }
  };
  return <aside role="complementary" aria-label={`Raport ${numeEchipa(echipa)}`} className="team-panel">
    <div className="gis-panel-heading"><h2 className="font-display font-semibold">{numeEchipa(echipa)}</h2><div className="flex gap-1"><Button variant="ghost" size="icon" aria-label={deschis ? "Restrânge panoul echipei" : "Extinde panoul echipei"} aria-expanded={deschis} onClick={() => setDeschis((v) => !v)}>{deschis ? <ChevronDown /> : <ChevronUp />}</Button><Button size="icon" variant="ghost" aria-label="Închide panoul echipei" onClick={onInchide}><X /></Button></div></div>
    {deschis && <div className="space-y-4 p-4">
      <section><h3 className="mb-2 font-semibold">Exemple</h3>{loading ? <p>Se încarcă…</p> : !lista.length ? <p>Nu sunt exemple</p> : <ul className="space-y-2">{lista.map((e, i) => <li key={i}><Button variant="ghost" className="team-example" disabled={busy} onClick={() => { setIndex(i); setText(e.text); }}><span className="font-semibold">{textApi(e["titlu"])}</span><span className="line-clamp-2 font-normal">{textApi(e.text)}</span></Button></li>)}</ul>}</section>
      <Button variant="outline" onClick={() => { const i = urmatorulExemplu(lista.length, index); setIndex(i); if (i >= 0) setText(lista[i]?.text ?? ""); }} disabled={busy || loading}><Shuffle />Alt exemplu</Button>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void trimite(); }}><label htmlFor="team-report-text" className="block font-semibold">Textul raportului</label><textarea id="team-report-text" rows={6} value={text} disabled={busy} onChange={(e) => setText(e.target.value)} className="w-full rounded border bg-background p-3" /><Button type="submit" className="w-full" disabled={busy || !text.trim()}><Send />{busy ? "Se trimite…" : "Trimite raportul"}</Button></form>
      {pas >= 0 && <ol aria-label="Progres raport" aria-live="polite" className="space-y-2">{PASI.map((label, i) => <li key={label} className={`report-progress ${i === pas ? "active" : ""}`}><span>{i < pas ? <Check className="size-4" /> : i === pas ? <LoaderCircle className="size-4 animate-spin" /> : <span className="size-4 rounded-full border" />}</span>{label}{i === pas && <span className="font-semibold"> · în curs</span>}{pas === 3 && <span className="sr-only">Finalizat</span>}</li>)}</ol>}
      {err && <p role="alert" className="text-destructive">Nu s-a putut trimite raportul</p>}
      {rez && <PrototipBanner rezultat={rez} />}
    </div>}
  </aside>;
}
