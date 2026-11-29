import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import FiseHarta from "@/components/FiseHarta";
import PrototipBanner from "@/components/PrototipBanner";
import { bandaElement, type Legenda } from "@/lib/gis";
import { numar, obiect, valoare, type Obiect } from "@/lib/rapoarte";
import { dataEveniment, etichetaEveniment, evenimentOperatiune, metriciOperatiune, schimbariEveniment } from "@/lib/timeline";
import { numeEchipa, textApi, valoareExtrasa } from "@/lib/standardizare";
import { listaObiecte } from "@/lib/explicatii-harta";
import Schimbari from "@/components/Schimbari";
import { minuteTracking } from "@/lib/tracking";

export default function FisaEveniment({ eveniment: e, legenda, onInchide, onExplica, onVezi }: { eveniment: Obiect; legenda: Legenda | null; onInchide: () => void; onExplica: (e: Obiect) => void; onVezi?: (id: string) => void }) {
  const [more, setMore] = useState(false);
  const s = obiect(e["standardizare"]), change = schimbariEveniment(e)[0] ?? {};
  const text = textApi(e["text_original"]);
  const operatiune = evenimentOperatiune(e), metrici = metriciOperatiune(e);
  const band = (v: unknown) => { const b = bandaElement({ banda: v }, legenda); return <span className="event-band"><span className="event-band-dot" style={{ background: b.culoare }} aria-hidden="true" />{b.text}</span>; };
  return <aside role="complementary" aria-label="Fișa evenimentului" className="event-sheet">
    <div className="gis-panel-heading"><h2>{operatiune ? textApi(e["eticheta_text"]) : <>{dataEveniment(e) ?? "—"} · {etichetaEveniment(e)}</>}</h2><Button variant="ghost" size="icon" aria-label="Închide fișa evenimentului" onClick={onInchide}><X /></Button></div>
    <div className="event-sheet-body"><p className="font-semibold">Echipa: {numeEchipa(e["echipa"] ?? e["sursa"]) !== "—" ? numeEchipa(e["echipa"] ?? e["sursa"]) : textApi(e["echipa"])}</p>
      {operatiune ? <>
        <time>{dataEveniment(e) ?? "—"}</time><p className="event-report">{textApi(e.rezumat)}</p>
        {metrici.durata != null && <p>Durată: {minuteTracking(metrici.durata)}</p>}
        {metrici.opriri != null && <p>Opriri: {textApi(metrici.opriri)}</p>}
        <div className="event-score-change"><span>{numar(e.scor_inainte ?? change.scor_inainte)} {band(e["banda_inainte"] ?? change["banda_inainte"])}</span><span aria-label="devine">→</span><span>{numar(e.scor_dupa ?? change.scor_dupa)} {band(e["banda_dupa"] ?? change["banda_dupa"] ?? change["banda"])}</span></div>
        <Schimbari compact rezultat={e} onVezi={onVezi ?? (() => onExplica(e))} />
      </> : <>
      <p className={more ? "event-report" : "event-report clamp-three"}>{text}</p>{text !== "—" && <Button variant="link" size="sm" onClick={() => setMore((m) => !m)} aria-expanded={more}>{more ? "mai puțin" : "mai mult"}</Button>}
      <section className="event-sheet-section"><h3>Ce a extras AI-ul</h3>{listaObiecte(s["campuri"]).slice(0, 4).map((c, i) => <p key={i}>{textApi(c.eticheta)}: {c["din"] === "lipsa" ? <><span>—</span> <span className="field-badge field-lipsa">lipsă</span></> : valoareExtrasa(c["valoare"])}</p>)}{!listaObiecte(s["campuri"]).length && <p>—</p>}</section>
      <section className="event-sheet-section"><h3>Decizia</h3><p>{e.decizie === "sters" && obiect(s.decizie).text == null && obiect(e.decizie).text == null ? valoare(e.decizie) : textApi(obiect(s.decizie).text ?? obiect(e.decizie).text ?? e.decizie)}</p><div className="event-score-change"><span>{numar(change.scor_inainte)} {band(change["banda_inainte"])}</span><span aria-label="devine">→</span><span>{numar(change.scor_dupa)} {band(change["banda_dupa"] ?? change["banda"])}</span></div></section>
      <PrototipBanner rezultat={e} /><FiseHarta rezultat={e} />
      </>}
      <Button variant="outline" size="sm" onClick={() => onExplica(e)}>De ce?</Button>
    </div>
  </aside>;
}
