import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useClicHarta, useTrimitereRaport } from "@/hooks/use-clic-harta";
import { getApiBase } from "@/lib/retea";
import { valoare } from "@/lib/rapoarte";
import { corpActiune, locatieOperatorDemo, mesajRacordare, textRacordare, textRacordareOperator, type Loc, type RaspunsOperator } from "@/lib/actiuni";
import { Coordonate, RezultatActiune, type PanelProps } from "./RezultatActiune";

export default function RacordarePanel({ harta, data, onSucces, onVezi, onInchide, readOnly = false }: PanelProps) {
  const [loc, setLoc] = useState<Loc | null>(null);
  const [adresa, setAdresa] = useState("");
  const [text, setText] = useState("");
  const manual = useRef(false);
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [operator, setOperator] = useState<RaspunsOperator | null>(null);
  const [operatorLoad, setOperatorLoad] = useState(false);
  const [fitKey, setFitKey] = useState(0);
  const operatorRequest = useRef<AbortController | null>(null);
  const t = useTrimitereRaport();
  const stergeOperator = () => { operatorRequest.current?.abort(); operatorRequest.current = null; setOperator(null); setOperatorLoad(false); };
  useClicHarta(harta, !readOnly && !t.load, (l) => { stergeOperator(); setLoc(l); }, () => onInchide());
  useEffect(() => () => { operatorRequest.current?.abort(); }, []);
  useEffect(() => { if (!manual.current) setText(loc ? textRacordare(loc, adresa) : adresa.trim() ? textRacordareOperator(adresa) : ""); }, [loc, adresa]);
  useEffect(() => { harta.setOverlay({ clic: loc, operator: operator?.ok ? operator.locatie : null, fitKey }); }, [harta, loc, operator, fitKey]);
  const folosesteOperator = async () => {
    if (readOnly || t.load || operatorLoad || loc || !adresa.trim()) return;
    const request = new AbortController();
    operatorRequest.current = request; setOperatorLoad(true); setOperator(null);
    const rezultat = await locatieOperatorDemo(getApiBase(), adresa, request.signal);
    if (request.signal.aborted || operatorRequest.current !== request) return;
    setOperator(rezultat); setOperatorLoad(false);
    if (rezultat.ok) setFitKey((k) => k + 1);
  };
  const trimite = async () => {
    if (readOnly || operatorLoad || (!loc && !operator?.ok) || !text.trim()) return;
    setMesaj(null);
    const rez = await t.trimite(corpActiune(text, "racordari", data, loc ? { locatie: loc } : { locatie_operator: operator?.ok ? operator.locatie : null }));
    if (rez) setMesaj(mesajRacordare(rez, await onSucces(rez, data)));
  };
  return <div className="space-y-2">
    <h3 className="font-display font-semibold">Cerere racordare casă</h3>
    <Coordonate loc={loc ?? (operator?.ok ? operator.locatie : null)} />
    <label className="block">Unde e casa (descrierea operatorului)
      <input value={adresa} disabled={t.load} onChange={(e) => { stergeOperator(); setAdresa(e.target.value); }} className="mt-1 w-full rounded border bg-card px-2 py-1" /></label>
    {!loc && <Button size="sm" variant="outline" onClick={folosesteOperator} disabled={readOnly || t.load || operatorLoad || !adresa.trim()} className="h-auto w-full whitespace-normal text-left">
      {operatorLoad ? "Se caută locația…" : "Folosește locația operatorului (simulată)"}
    </Button>}
    {operator && <div role={operator.ok ? "status" : "alert"} className="space-y-1 break-words">
      <p className={operator.ok ? "text-net-violet" : "text-destructive"}>{operator.ok ? `Locație simulată din descriere: ${operator.locatie.zona ?? "—"}` : operator.mesaj}</p>
      {operator.indicii.length ? <ul className="space-y-1">{operator.indicii.map((i, k) => {
        const negasit = !operator.ok && operator.cereClic || i.gasit === false;
        return <li key={k}>
          <span className={negasit ? "text-destructive" : i.gasit === true ? "text-net-green" : "text-muted-foreground"}>{negasit ? "✗" : i.gasit === true ? "✓" : "—"}</span>
          {" "}{valoare(i.tip)}: {valoare(i.valoare)}{negasit && " · negăsit"}
        </li>;
      })}</ul> : <p>Indicii: —</p>}
      {!operator.ok && operator.cereClic && <p>Dă clic pe hartă pentru locație</p>}
    </div>}
    <label className="block">Textul cererii
      <textarea rows={3} value={text} onChange={(e) => { manual.current = true; setText(e.target.value); }} className="mt-1 w-full rounded border bg-card p-2" /></label>
    <div className="flex gap-2">
      <Button size="sm" onClick={trimite} disabled={readOnly || t.load || operatorLoad || (!loc && !operator?.ok) || !text.trim()}>{t.load ? "Se trimite…" : "Trimite cererea"}</Button>
      <Button size="sm" variant="outline" onClick={() => onInchide()}>Anulează</Button>
    </div>
    {readOnly && <p className="text-muted-foreground">Disponibil doar în scenariul normal</p>}
    <RezultatActiune err={t.err} rez={t.rez} mesaj={mesaj} onVezi={onVezi} />
  </div>;
}
