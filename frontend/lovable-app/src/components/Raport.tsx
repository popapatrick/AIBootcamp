import { useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp, FileText, Network, Send, Shuffle, Wrench, Zap } from "lucide-react";
import Schimbari from "@/components/Schimbari";
import PrototipBanner from "@/components/PrototipBanner";
import GeocodarePas from "@/components/GeocodarePas";
import { Button } from "@/components/ui/button";
import { PasSpecial } from "@/components/actiuni/PasSpecial";
import { getApiBase } from "@/lib/retea";
import { bandaElement, type Legenda } from "@/lib/gis";
import { campuriPas, corpRaport, exempluDiferit, numar, numePas, obiect, pasiOrdonati, procent, texteExemple, valoare, type Obiect } from "@/lib/rapoarte";
import { semnExtractie, sursaLocatieLizibila } from "@/lib/etichete";
import { analizaHarta, cautareStrada } from "@/lib/explicatii-harta";
import { FisaAnaliza, FisaStrada } from "@/components/FiseHarta";

const SURSE = [
  { value: "racordari", label: "Racordări", icon: Network },
  { value: "investitii", label: "Investiții", icon: Zap },
  { value: "mentenanta", label: "Mentenanță", icon: Wrench },
] as const;
const EXEMPLE = [
  { sursa: "mentenanta", data: "2026-10-29", text: "Lipsește din GIS un stâlp nou la coordonatele 44.281738, 26.064996, pe strada din colț." },
  { sursa: "racordari", data: "2026-10-31", text: "Nod lipsă din GIS: stâlpul nou 7011223 la coordonatele 44.281738, 26.064996, între nodurile 7322194 și 7456900. Lucrare executată." },
  { sursa: "apel_client", data: "2026-10-30", text: "Nu am curent, coordonate 44.2829, 26.0646, client C-10234." },
];
export function EchipeBara({ onAlege, activa }: { onAlege: (sursa: string) => void; activa?: string | null }) {
  return <div role="group" aria-label="Echipe" className="flex flex-wrap gap-2">{[...SURSE].reverse().map((s) =>
    <Button key={s.value} variant={activa === s.value ? "default" : "outline"} aria-pressed={activa === s.value} size="sm" onClick={() => onAlege(s.value)}>{activa === s.value ? <Check /> : <s.icon />}{s.label}</Button>)}</div>;
}
const TITLURI: Record<string, string> = { trace: "Trasare (trace)", extractie: "1. Text → structură", geocodare: "Geocodare", potrivire: "2. Potrivire pe rețea", predictie: "3. Predicție", scor: "4. Scor și decizie" };
const CHEI: Record<string, string[]> = {
  trace: ["status", "metoda", "rezumat"],
  extractie: ["tip", "status", "referinta", "campuri_lipsa"],
  potrivire: ["status", "element_id", "metoda", "calitate", "motiv"],
  predictie: ["metoda", "urmeaza_strada", "propunere", "scor_propunere"],
  scor: ["scor_propunere", "scor_nou", "nivel", "decizie", "factori", "motive"],
};
const ETICHETE: Record<string, string> = { scor_propunere: "scor propunere", scor_nou: "scor element", element_id: "element", campuri_lipsa: "câmpuri lipsă", urmeaza_strada: "urmează strada" };

function Motive({ motive }: { motive: unknown }) {
  if (!Array.isArray(motive) || !motive.length) return <span className="text-muted-foreground">—</span>;
  return <ul className="space-y-1">{motive.map((m, i) => <li key={i}>
    {typeof m === "string" ? m : valoare(m?.text ?? m)}
    {typeof m?.efect === "number" && <span className={m.efect > 0 ? "text-net-green" : m.efect < 0 ? "text-net-red" : "text-muted-foreground"}> ({m.efect > 0 ? "+" : ""}{numar(m.efect)})</span>}
  </li>)}</ul>;
}
export function Pas({ pas: brut, context = "raport" }: { pas: Obiect; context?: "raport" | "eveniment" }) {
  const pas: Obiect & { nume: string } = { ...brut, nume: numePas(brut) };
  const r = campuriPas(pas);
  if (pas.nume === "cautare_strada") { const s = cautareStrada({ pasi: [brut] }); return s ? <FisaStrada pas={s} /> : null; }
  if (pas.nume === "analiza_harta") { const s = analizaHarta({ pasi: [brut] }); return s ? <FisaAnaliza pas={s} /> : null; }
  const known = CHEI[pas.nume] ?? [];
  const arataSursa = pas.nume === "potrivire" || pas.nume === "predictie";
  const metadata = ["nume", "pas", "rezultat", "detalii", "incredere", "metoda_cod", ...(pas.nume === "extractie" && pas.motiv != null ? ["motiv"] : [])];
  const chei = [...known, ...Object.keys(r).filter((k) => !known.includes(k) && !metadata.includes(k) && !(arataSursa && k === "sursa_locatie") && !(pas.motive && k === "motive") && !(pas.nume === "trace" && k === "sursa"))];
  const sursaLocatie = r["sursa_locatie"] ?? pas["sursa_locatie"];
  const semn = pas.nume === "extractie" ? semnExtractie(pas["metoda_cod"] ?? r["metoda_cod"]) : null;
  const titluEveniment: Record<string, string> = { extractie: "Extracție", geocodare: "Geocodare", trace: "Trace", potrivire: "Potrivire", predictie: "Predicție", scor: "Scor" };
  return <article className="rounded-md border bg-card p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-display font-semibold">{(context === "eveniment" ? titluEveniment[pas.nume] : TITLURI[pas.nume]) ?? valoare(pas.nume)}</h3>
      <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs">încredere {context === "eveniment" ? procent(pas.incredere) : numar(pas.incredere)}</span>
    </div>
    {pas.nume === "extractie" && <div className="mt-2">
      {semn ? <span className={`semn-extractie ${semn.clasa}`} title={semn.tooltip}>{semn.text}</span> : <span className="text-muted-foreground">—</span>}
      {pas.motiv != null && typeof pas.motiv === "string" && <p className="mt-1 text-xs text-muted-foreground">{pas.motiv}</p>}
    </div>}
    {arataSursa && <p className="mt-3 text-sm">Sursa locației: <span className="font-medium">{sursaLocatieLizibila(sursaLocatie)}</span>
      {sursaLocatie === "operator_simulat" && <span className="semn-extractie semn-ai-api ml-2">simulat</span>}
    </p>}
    {pas.nume === "trace" && <p className="mt-3 text-sm font-medium">Traseu: {r["sursa"] === "simulat" ? "simulat" : r["sursa"] === "real" ? "real" : valoare(r["sursa"])}</p>}
    {pas.nume === "geocodare" ? <GeocodarePas pas={pas} /> : (pas.nume === "trace" || (pas.nume === "potrivire" && r.status === "zona")) ? <PasSpecial pas={pas} /> : pas.rezultat != null && typeof pas.rezultat !== "object" ? <p className="mt-3 text-sm">{valoare(pas.rezultat)}</p> : <dl className="mt-3 grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
      {chei.map((k) => <div key={k} className="contents">
        <dt className="break-words text-muted-foreground">{ETICHETE[k] ?? k.replaceAll("_", " ")}</dt>
        <dd className="min-w-0 break-words font-medium">
          {k === "campuri_lipsa" && Array.isArray(r[k]) && r[k].length ? <ul>{r[k].map((camp: unknown, i: number) => <li key={i} className="text-destructive">{valoare(camp)}: lipsă</li>)}</ul>
            : k === "motive" ? <Motive motive={r[k] ?? pas.motive} />
            : k === "factori" && r[k] && typeof r[k] === "object" ? <ul className="space-y-1">{Object.entries(r[k]).map(([key, v]) => <li key={key}>{key}: {valoare(v)}</li>)}</ul>
            : valoare(r[k])}
        </dd>
      </div>)}
    </dl>}
    {(context === "eveniment" || pas.motive && pas.nume !== "scor") && <div className="mt-3 border-t pt-2 text-sm"><p className="mb-1 font-semibold">Motive</p><Motive motive={pas.motive} /></div>}
  </article>;
}


export default function Raport({ onVezi, onProcesat, readOnly = false, legenda = null, sursaAleasa, onSursa, onStandardizare }: {
  onVezi: (id: string) => void; onProcesat: (rezultat: Obiect, data: string) => Promise<void>; readOnly?: boolean; legenda?: Legenda | null; sursaAleasa?: string; onSursa?: (sursa: string) => void; onStandardizare?: (rezultat: Obiect, text: string) => void;
}) {
  const [sursaLocala, setSursa] = useState("mentenanta");
  const sursa = sursaAleasa ?? sursaLocala;
  const [data, setData] = useState("");
  const [text, setText] = useState("");
  const [rez, setRez] = useState<Obiect | null>(null);
  const [trimiteText, setTrimiteText] = useState("");
  const [load, setLoad] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pipeline, setPipeline] = useState(false);
  const [exLoad, setExLoad] = useState(false);
  const [exMsg, setExMsg] = useState<string | null>(null);
  const exempluAnterior = useRef<Record<string, string>>({});
  const exampleRequest = useRef(0);

  const alegeSursa = (v: string) => { exampleRequest.current++; setExLoad(false); setExMsg(null); setSursa(v); onSursa?.(v); };
  const genereaza = async () => {
    const request = ++exampleRequest.current;
    const base = getApiBase();
    setExLoad(true); setExMsg(null);
    try {
      if (!base) throw new Error();
      const r = await fetch(`${base}/exemple?sursa=${encodeURIComponent(sursa)}`);
      if (!r.ok) throw new Error();
      const next = exempluDiferit(texteExemple(await r.json()), exempluAnterior.current[sursa]);
      if (request !== exampleRequest.current) return;
      if (!next) { setExMsg("Fără exemple pentru această sursă"); return; }
      exempluAnterior.current[sursa] = next;
      setText(next);
    } catch { if (request === exampleRequest.current) setExMsg("Fără exemple pentru această sursă"); }
    finally { if (request === exampleRequest.current) setExLoad(false); }
  };
  const proceseaza = async () => {
    const base = getApiBase();
    if (!base) { setErr("API indisponibil, setează API_BASE"); return; }
    if (readOnly || load || !text.trim()) return;
    exampleRequest.current++; setExLoad(false);
    setLoad(true); setErr(null); setRez(null); setPipeline(false);
    try {
      const r = await fetch(`${base}/rapoarte`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpRaport(text, sursa, data)) });
      if (!r.ok) throw new Error();
      const rezultat = obiect(await r.json());
      setRez(rezultat); setTrimiteText(text);
      onStandardizare?.(rezultat, text);
      await onProcesat(rezultat, data);
    } catch { setErr("API indisponibil, setează API_BASE"); }
    finally { setLoad(false); }
  };
  const pasi = pasiOrdonati(rez);
  const prop = Array.isArray(rez?.modificari) ? rez.modificari.find((m: unknown) => m && typeof m === "object") : null;

  return <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
    <div className="flex items-center gap-2"><FileText className="size-5 text-primary" /><h2 className="font-display text-xl font-semibold">Proces raport</h2></div>
    <form onSubmit={(e) => { e.preventDefault(); void proceseaza(); }} className="space-y-4">
      <div role="group" aria-label="Sursă raport" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SURSE.map((s) => <Button key={s.value} type="button" variant={sursa === s.value ? "default" : "outline"} aria-pressed={sursa === s.value}
          onClick={() => alegeSursa(s.value)} disabled={load} className="h-auto min-h-20 flex-col gap-1 whitespace-normal px-2 py-3 text-center">
          <s.icon /><span>{s.label}</span>
        </Button>)}
      </div>
      <label className="block text-sm" htmlFor="report-date">Dată (opțional)</label>
      <input id="report-date" type="date" value={data} disabled={load} onChange={(e) => setData(e.target.value)} className="rounded-md border bg-card px-3 py-2 text-sm" />
      <label htmlFor="report-text" className="block text-sm font-semibold">Textul raportului</label>
      <textarea id="report-text" value={text} disabled={load} onChange={(e) => setText(e.target.value)} rows={7}
        placeholder="Scrie aici observațiile din teren, lucrarea executată sau apelul clientului…" className="w-full resize-y rounded-md border bg-card p-3 text-sm" />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={readOnly || load || !text.trim()}><Send />{load ? "Se procesează…" : "Trimite raport"}</Button>
        <Button type="button" variant="outline" onClick={genereaza} disabled={exLoad || load}><Shuffle />{exLoad ? "Se încarcă…" : "Generează exemplu"}</Button>
      </div>
      {exMsg && <p role="status" className="text-sm text-muted-foreground">{exMsg}</p>}
      <div className="border-t pt-3 text-sm">
        <p className="mb-2 font-semibold text-muted-foreground">Exemple demo</p>
        {EXEMPLE.map((e, i) => <Button key={i} type="button" variant="ghost" disabled={load} onClick={() => { alegeSursa(e.sursa); setText(e.text); setData(e.data); }}
          className="block h-auto w-full whitespace-normal px-2 py-2 text-left text-sm font-normal">
          <b>{i + 1}. {e.sursa === "apel_client" ? "Apel client" : SURSE.find((s) => s.value === e.sursa)?.label} · {e.data}:</b> „{e.text}"
        </Button>)}
      </div>
    </form>
    {err && <p role="alert" className="rounded-md border border-destructive p-3 text-sm font-semibold text-destructive">{err}</p>}
    {rez && <section className="space-y-4 border-t pt-5">
      <PrototipBanner rezultat={rez} />
      <div className="flex flex-wrap items-center gap-2 text-sm"><Check className="size-4 text-net-green" />Eveniment <b className="font-mono">{valoare(rez.event_id)}</b> · decizie <b>{valoare(rez.decizie)}</b></div>
      {prop ? <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="font-semibold">Propunere</span><b className="font-mono">{valoare(prop.element_id)}</b>
        <span className="inline-flex items-center gap-2"><span className="gis-band-swatch" style={{ background: bandaElement(prop, legenda).culoare }} />{bandaElement(prop, legenda).text}</span>
        <span className="font-display text-xl font-semibold">{numar(prop.scor)}</span>
        {prop.element_id != null && <Button variant="outline" size="sm" onClick={() => onVezi(String(prop.element_id))}>Vezi pe hartă</Button>}
      </div> : <p className="text-sm"><b>Propunere</b> · —</p>}
      <Button variant="outline" onClick={() => setPipeline((v) => !v)} aria-expanded={pipeline} aria-controls="report-pipeline">
        {pipeline ? <ChevronUp /> : <ChevronDown />} {pipeline ? "Ascunde procesarea" : "Arată procesarea"}
      </Button>
      {pipeline && <div id="report-pipeline" role="region" aria-label="Procesarea raportului" className="space-y-4">
        <article className="rounded-md border bg-card p-4"><h3 className="font-display font-semibold">0. Text original</h3><p className="mt-2 break-words text-sm italic">„{trimiteText}"</p></article>
        {pasi.length ? pasi.map((pas, i) => <Pas key={`${pas.nume}-${i}`} pas={pas} />) : <p className="text-muted-foreground">—</p>}
        <Schimbari rezultat={rez} onVezi={onVezi} />
      </div>}
    </section>}
  </div>;
}
