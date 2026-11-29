import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { getApiBase } from "@/lib/retea";
import { useClicHarta, useTrimitereRaport } from "@/hooks/use-clic-harta";
import { corpActiune, detecteazaOpriri, isoPlus, listaTrasee, min1, overlayTrace, rezultatPas, textTraseu,
  type Loc, type OverlaySpec, type PunctTraseu, type Traseu } from "@/lib/actiuni";
import { RezultatActiune, type PanelProps } from "./RezultatActiune";

export default function TraseuPanel({ harta, data: dataTimeline, onSucces, onVezi, onInchide }: PanelProps) {
  const [trasee, setTrasee] = useState<Traseu[] | null>(null);
  const [alesId, setAlesId] = useState("");
  const [puncte, setPuncte] = useState<PunctTraseu[]>([]);
  const [data, setData] = useState(dataTimeline);
  const [adresa, setAdresa] = useState("");
  const [text, setText] = useState(textTraseu(""));
  const manual = useRef(false);
  const [editare, setEditare] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const [fitKey, setFitKey] = useState(0);
  const [dupa, setDupa] = useState<Pick<OverlaySpec, "opriri" | "alegere" | "pulse"> | null>(null);
  const [mesaj, setMesaj] = useState<string | null>(null);
  const t = useTrimitereRaport();

  useEffect(() => {
    const base = getApiBase();
    if (!base) { setTrasee([]); return; }
    fetch(`${base}/trasee-demo`).then((r) => (r.ok ? r.json() : [])).then((j) => setTrasee(listaTrasee(j))).catch(() => setTrasee([]));
  }, []);
  useEffect(() => { if (!manual.current) setText(textTraseu(adresa)); }, [adresa]);
  const ales = trasee?.find((x) => x.id === alesId) ?? null;
  const alege = (id: string) => {
    setAlesId(id); const x = trasee?.find((y) => y.id === id);
    if (!x) return;
    setPuncte(x.puncte); setAdresa(x.adresa); if (x.data) setData(x.data);
    setSel(null); setDupa(null); setFitKey((k) => k + 1);
  };
  const deseneaza = () => { setAlesId(""); setPuncte([]); setSel(null); setDupa(null); setEditare(true); };
  const sterge = () => { setPuncte([]); setSel(null); setDupa(null); setAlesId(""); setEditare(false); };

  const clic = (l: Loc) => {
    setPuncte((ps) => {
      if (sel != null && ps[sel]) { const c = [...ps]; c[sel] = { ...c[sel]!, ...l }; return c; }
      const last = ps.at(-1);
      return [...ps, { t: last ? isoPlus(last.t, 25) : `${data || dataTimeline}T08:00:00`, ...l }];
    });
    setSel(null);
  };
  useClicHarta(harta, editare && !t.load, clic, () => { setEditare(false); setSel(null); });
  const opriri = useMemo(() => detecteazaOpriri(puncte), [puncte]);
  useEffect(() => {
    harta.setOverlay({ traseu: { puncte, selectat: sel, editabil: editare }, opriri: dupa ? dupa.opriri : opriri,
      alegere: dupa?.alegere ?? null, pulse: dupa?.pulse ?? [], fitKey }, {
      onPunct: (i) => { if (editare) setSel(i); },
      onMutaPunct: (i, l) => setPuncte((ps) => ps.map((p, k) => (k === i ? { ...p, ...l } : p))),
    });
  }, [harta, puncte, sel, editare, opriri, dupa, fitKey]);

  const trimite = async () => {
    if (puncte.length < 2 || !text.trim()) return;
    setMesaj(null); setEditare(false); setSel(null);
    const rez = await t.trimite(corpActiune(text, "mentenanta", data, { trace: puncte }));
    if (!rez) return;
    await onSucces(rez, data);
    setDupa(overlayTrace(rez));
    if (rezultatPas(rez, "trace")?.status === "fara_opriri") setMesaj("Nicio oprire detectată, locația nu se poate deduce");
  };

  return <div className="space-y-2">
    <h3 className="font-display font-semibold">Traseu ultima oră (simulat)</h3>
    {trasee == null ? <p className="text-muted-foreground">Se încarcă traseele…</p>
      : trasee.length ? <select aria-label="Traseu" value={alesId} onChange={(e) => alege(e.target.value)} className="w-full rounded border bg-card px-2 py-1">
        <option value="">Alege un traseu…</option>
        {trasee.map((x) => <option key={x.id} value={x.id}>{x.descriere}</option>)}
      </select> : <p className="text-muted-foreground">Niciun traseu gata făcut</p>}
    <div className="flex flex-wrap gap-1">
      <Button size="sm" variant="outline" onClick={deseneaza}>Desenează traseu</Button>
      <Button size="sm" variant={editare ? "default" : "outline"} aria-pressed={editare} onClick={() => { setEditare((v) => !v); setSel(null); }}>Editează traseul</Button>
      <Button size="sm" variant="outline" disabled={sel == null} onClick={() => { setPuncte((ps) => ps.filter((_, k) => k !== sel)); setSel(null); }}>Șterge punctul selectat</Button>
      <Button size="sm" variant="outline" disabled={!ales} onClick={() => ales && alege(ales.id)}>Resetează la traseul ales</Button>
      <Button size="sm" variant="outline" onClick={sterge}>Șterge traseul</Button>
    </div>
    {editare && <p className="text-muted-foreground">{sel != null ? "Fă clic pe hartă pentru noua poziție a punctului." : "Clic pe hartă = punct nou la sfârșit; clic pe un punct îl selectează."}</p>}
    <p>Puncte: <b>{puncte.length}</b> · Opriri (previzualizare): {opriri.length ? opriri.map((o) => `${min1(o.durata_min)} min${o.stea ? " ★" : ""}`).join(", ") : "—"}</p>
    <p>Data: <span className="font-mono">{data || "—"}</span></p>
    <label className="block">Adresă
      <input value={adresa} onChange={(e) => setAdresa(e.target.value)} className="mt-1 w-full rounded border bg-card px-2 py-1" /></label>
    <label className="block">Textul raportului
      <textarea rows={3} value={text} onChange={(e) => { manual.current = true; setText(e.target.value); }} className="mt-1 w-full rounded border bg-card p-2" /></label>
    <div className="flex gap-2">
      <Button size="sm" onClick={trimite} disabled={t.load || puncte.length < 2 || !text.trim()}>{t.load ? "Se trimite…" : "Trimite raportul tabletei"}</Button>
      <Button size="sm" variant="outline" onClick={() => onInchide(puncte.length > 0)}>Anulează</Button>
    </div>
    <RezultatActiune err={t.err} rez={t.rez} mesaj={mesaj} onVezi={onVezi} />
  </div>;
}
