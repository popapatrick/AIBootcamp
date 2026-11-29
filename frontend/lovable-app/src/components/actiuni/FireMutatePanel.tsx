import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useClicHarta, useTrimitereRaport } from "@/hooks/use-clic-harta";
import { corpActiune, mesajFireMutate, textFireMutate, zonaDinRezultat, type Loc, type OverlaySpec } from "@/lib/actiuni";
import { Coordonate, RezultatActiune, type PanelProps } from "./RezultatActiune";

export default function FireMutatePanel({ harta, data, onSucces, onVezi, onInchide }: PanelProps) {
  const [loc, setLoc] = useState<Loc | null>(null);
  const [motiv, setMotiv] = useState("sens giratoriu");
  const [text, setText] = useState("");
  const manual = useRef(false);
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [zona, setZona] = useState<OverlaySpec["zona"]>(null);
  const [fitKey, setFitKey] = useState(0);
  const t = useTrimitereRaport();
  useClicHarta(harta, !t.load, (l) => { setLoc(l); setZona(null); }, () => onInchide());
  useEffect(() => { if (loc && !manual.current) setText(textFireMutate(motiv, loc)); }, [loc, motiv]);
  useEffect(() => { harta.setOverlay({ clic: loc, zona, fitKey }); }, [harta, loc, zona, fitKey]);
  const trimite = async () => {
    if (!loc || !text.trim()) return;
    setMesaj(null); setZona(null);
    const rez = await t.trimite(corpActiune(text, "mentenanta", data, { locatie: loc }));
    if (!rez) return;
    const snap = await onSucces(rez, data);
    const z = zonaDinRezultat(rez, loc);
    setZona(z); if (z) setFitKey((k) => k + 1);
    setMesaj(mesajFireMutate(rez, snap));
  };
  return <div className="space-y-2">
    <h3 className="font-display font-semibold">Fire mutate</h3>
    <Coordonate loc={loc} />
    <label className="block">Motiv
      <input value={motiv} onChange={(e) => setMotiv(e.target.value)} className="mt-1 w-full rounded border bg-card px-2 py-1" /></label>
    <label className="block">Textul raportului
      <textarea rows={3} value={text} onChange={(e) => { manual.current = true; setText(e.target.value); }} className="mt-1 w-full rounded border bg-card p-2" /></label>
    <div className="flex gap-2">
      <Button size="sm" onClick={trimite} disabled={t.load || !loc || !text.trim()}>{t.load ? "Se trimite…" : "Trimite"}</Button>
      <Button size="sm" variant="outline" onClick={() => onInchide()}>Anulează</Button>
    </div>
    <RezultatActiune err={t.err} rez={t.rez} mesaj={mesaj} onVezi={onVezi} />
  </div>;
}
