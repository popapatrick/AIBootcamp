import { useEffect, useState, type CSSProperties } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import PrototipBanner from "@/components/PrototipBanner";
import { bandaElement, proportieScor, type Legenda } from "@/lib/gis";
import { numar, obiect, type Obiect } from "@/lib/rapoarte";
import { sectiuniVizibile, textApi, valoareExtrasa } from "@/lib/standardizare";
import { NOTA_TREAPTA, predictieSlaba } from "@/lib/etichete";

export default function StandardizarePanel({ rezultat, textOriginal, animat, legenda, onInchide }: {
  rezultat: Obiect; textOriginal: unknown; animat: boolean; legenda: Legenda | null; onInchide: () => void;
}) {
  const [reveal, setReveal] = useState(animat ? 0 : 4);
  const [deschis, setDeschis] = useState(true);
  useEffect(() => {
    if (!animat || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setReveal(4); return; }
    setReveal(0);
    const start = Date.now();
    const timer = setInterval(() => { const n = sectiuniVizibile(Date.now() - start, false); setReveal(n); if (n === 4) clearInterval(timer); }, 600);
    return () => clearInterval(timer);
  }, [rezultat, animat]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "Escape") onInchide(); }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [onInchide]);
  const s = obiect(rezultat["standardizare"]);
  const metoda = s["metoda_eticheta"] ?? rezultat["metoda_eticheta"];
  const campuri = Array.isArray(s["campuri"]) ? s["campuri"].filter((c: unknown) => c && typeof c === "object").map(obiect) : [];
  const localizare = obiect(s["localizare"]), decizie = obiect(s.decizie);
  const banda = bandaElement(decizie, legenda);
  const slaba = predictieSlaba(rezultat.predictie ?? s.predictie);
  return <aside className="standard-panel" role="complementary" aria-label="Ce a înțeles AI-ul">
    <div className="gis-panel-heading"><h2 className="font-display font-semibold">Ce a înțeles AI-ul</h2><div className="flex gap-1">
      <Button size="icon" variant="ghost" aria-label={deschis ? "Restrânge explicația AI" : "Extinde explicația AI"} aria-expanded={deschis} onClick={() => setDeschis((v) => !v)}>{deschis ? <ChevronDown /> : <ChevronUp />}</Button>
      <Button size="icon" variant="ghost" aria-label="Închide Ce a înțeles AI-ul" onClick={onInchide}><X /></Button>
    </div></div>
    {deschis && <div className="space-y-4 p-4" aria-live="polite">
      <p className="whitespace-pre-wrap break-words border-l-2 border-primary pl-3">{textApi(textOriginal)}</p>
      <span className="standard-method">{textApi(metoda)}</span>
      {metoda === "Regex (simplificat)" && <p>Rezervă simplificată, fără AI</p>}
      <PrototipBanner rezultat={rezultat} />
      {slaba && <p className="flex flex-wrap gap-2"><span className="semn-extractie semn-predictie-slaba">predicție slabă</span>{slaba.treapta != null && <span title={NOTA_TREAPTA}>treapta {slaba.treapta}</span>}</p>}
      {reveal >= 1 && <section className="standard-section"><h3>Câmpuri extrase</h3>{campuri.length ? <table className="w-full text-left"><tbody>{campuri.map((c: Obiect, i: number) => <tr key={i} className="border-b align-top">
        <th className="py-2 pr-2 font-medium">{textApi(c["eticheta"])}</th><td className="break-words py-2">{c["din"] === "lipsa" ? "—" : valoareExtrasa(c["valoare"])}</td>
        <td className="py-2 pl-2"><span className={`field-badge field-${["text", "dedus", "lipsa"].includes(c["din"]) ? c["din"] : "lipsa"}`}>{({ text: "Din text", dedus: "Dedus", lipsa: "Lipsă" } as Record<string, string>)[String(c["din"])] ?? "—"}</span></td>
      </tr>)}</tbody></table> : <p>—</p>}</section>}
      {reveal >= 2 && <section className="standard-section"><h3>Ce lipsește</h3><p>{Array.isArray(s["lipsa"]) ? s["lipsa"].length ? `Lipsesc: ${s["lipsa"].map(textApi).join(", ")}` : "Nu lipsește nimic" : "—"}</p></section>}
      {reveal >= 3 && <section className="standard-section"><h3>Cum am localizat</h3><p className="whitespace-pre-wrap">{textApi(localizare.text)}</p>
        {localizare["precizie_m"] != null && <p>Precizie: ±{textApi(localizare["precizie_m"])} m</p>}
        {localizare["plafon"] != null && <p>Plafon acuratețe: {textApi(localizare["plafon"])}</p>}
        {localizare["indiciu"] != null && <p>Indiciu: {textApi(localizare["indiciu"])}</p>}
      </section>}
      {reveal >= 4 && <section className="standard-section"><h3>Decizia</h3><p className="whitespace-pre-wrap">{textApi(decizie.text)}</p>
        <div className="gis-accuracy" role="meter" aria-label="Acuratețea deciziei" aria-valuemin={0} aria-valuemax={1} aria-valuenow={proportieScor(decizie.scor)} aria-valuetext={`${banda.text}, ${numar(decizie.scor)}`} style={{ "--accuracy-color": banda.culoare, "--accuracy-width": `${proportieScor(decizie.scor) * 100}%` } as CSSProperties}><span /></div>
        <p>Scor {numar(decizie.scor)} · {banda.text}</p>
      </section>}
    </div>}
  </aside>;
}
