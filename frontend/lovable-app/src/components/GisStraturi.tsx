import { useEffect, useState, type CSSProperties } from "react";
import { ChevronDown, ChevronRight, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { bandaElement, culoareApi, type Fundal, type Legenda, type Straturi } from "@/lib/gis";
import { valoare } from "@/lib/rapoarte";
import { textApi } from "@/lib/standardizare";

const STRATURI = [["gis", "Rețea GIS"], ["rapoarte", "Din rapoarte"], ["predictii", "Predicții"], ["verificat", "Elemente de verificat"], ["zona", "Zona prototipului"]] as const;
export default function GisStraturi({ straturi, onStraturi, fundal, onFundal, legenda, loading }: {
  straturi: Straturi; onStraturi: (s: Straturi) => void; fundal: Fundal; onFundal: (v: Fundal) => void; legenda: Legenda | null; loading: boolean;
}) {
  const [deschis, setDeschis] = useState(true);
  const [legendaDeschisa, setLegendaDeschisa] = useState(true);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setDeschis(false); setLegendaDeschisa(false); } };
    window.addEventListener("keydown", esc); return () => window.removeEventListener("keydown", esc);
  }, []);
  return <aside className={`gis-layers ${deschis ? "" : "collapsed"}`} aria-label="Straturi și legendă">
    <Button variant="ghost" className="w-full justify-between" aria-expanded={deschis} aria-controls="gis-straturi" onClick={() => setDeschis((v) => !v)}>
      <span className="flex items-center gap-2"><Layers />Straturi</span>{deschis ? <ChevronDown /> : <ChevronRight />}
    </Button>
    {deschis && <div id="gis-straturi" className="space-y-2 p-3">
      {STRATURI.map(([key, label]) => <label key={key} htmlFor={`layer-${key}`} className="gis-layer-row">
        <Checkbox id={`layer-${key}`} checked={straturi[key]} onCheckedChange={(v) => onStraturi({ ...straturi, [key]: v === true })} /><span>{label}</span>
      </label>)}
      <fieldset className="border-t pt-3"><legend className="px-1 font-semibold">Străzi</legend>
        <div className="flex flex-col gap-1" role="group" aria-label="Fundal străzi">{([["osm", "OSM standard"], ["gri", "Gri deschis"]] as const).map(([key, label]) =>
          <Button key={key} size="sm" variant={fundal === key ? "default" : "outline"} aria-pressed={fundal === key} onClick={() => onFundal(key)}>{label}</Button>)}</div>
      </fieldset>
    </div>}
    <section className="border-t" aria-label="Legendă hartă">
      <Button variant="ghost" className="w-full justify-between" aria-expanded={legendaDeschisa} aria-controls="gis-legenda" onClick={() => setLegendaDeschisa((v) => !v)}>Legendă{legendaDeschisa ? <ChevronDown /> : <ChevronRight />}</Button>
      {legendaDeschisa && <div id="gis-legenda" className="space-y-2 p-3">
        {loading ? <p>Se încarcă…</p> : !legenda ? <p role="status">Legenda indisponibilă</p> : <>
          {legenda.benzi.map((b, i) => <div key={i} className="gis-legend-row" tabIndex={0} title={`De la: ${valoare(b.de_la)}`} style={{ "--legend-color": bandaElement({ banda: b.banda }, legenda).culoare } as CSSProperties}><span className="gis-legend-square" aria-hidden="true" />{b.text}</div>)}
          {legenda.linii.map((l, i) => <div key={i} className="gis-legend-row" style={{ "--legend-color": culoareApi(l["culoare"]) ?? "var(--gis-neutral)" } as CSSProperties}><span className={`gis-legend-line ${["punctat", "punctata", "dashed", "dotted"].includes(String(l["stil"])) ? "dashed" : ""}`} aria-hidden="true" />{textApi(l.text)}</div>)}
          {legenda.insigne.map((b, i) => <div key={i} className="gis-legend-row"><span className="font-semibold">{textApi(b["cod"])}</span>{textApi(b.text)}</div>)}
          {!legenda.benzi.length && !legenda.linii.length && !legenda.insigne.length && <p>—</p>}
        </>}
      </div>}
    </section>
  </aside>;
}
