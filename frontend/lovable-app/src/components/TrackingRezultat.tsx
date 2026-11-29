import type { CSSProperties } from "react";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bandaElement, type Legenda } from "@/lib/gis";
import { numar, type Obiect } from "@/lib/rapoarte";
import { textApi } from "@/lib/standardizare";
import { contoareTracking, coordTracking, opririVizibile } from "@/lib/tracking";

export function PunctBanda({ banda, legenda }: { banda: unknown; legenda: Legenda | null }) {
  const band = bandaElement({ banda }, legenda);
  return <span className="event-band-dot tracking-band-dot" title={band.text} aria-label={band.text} style={{ "--tracking-band": band.culoare } as CSSProperties} />;
}
export default function TrackingRezultat({ rezultat: r, secunde, legenda, onFocus }: { rezultat: Obiect; secunde: number; legenda: Legenda | null; onFocus: (s: Obiect) => void }) {
  if (r.decizie === "fara_efect") return <section className="tracking-result" aria-label="Rezultatul turei"><h2 className="font-semibold">Tura echipei {textApi(r["echipa_eticheta"])}</h2><p role="status">Tura a fost deja aplicată, fără modificări.</p></section>;
  const visible = opririVizibile(r, secunde), counts = contoareTracking({ tracking: visible });
  return <section className="tracking-result" aria-label="Rezultatul turei"><h2 className="font-semibold">Tura echipei {textApi(r["echipa_eticheta"])}</h2>
    <div className="tracking-counts"><p><strong>{counts.confirmati}</strong> Stâlpi confirmați</p><p><strong>{counts.presupusi}</strong> Stâlpi presupuși</p><p><strong>{counts.scurte}</strong> Opriri scurte</p></div>
    <ul className="tracking-confirmed">{visible.filter((s) => s.tip === "validare").map((s, i) => <li key={`${s.element_id ?? i}-${i}`}><Button variant="ghost" disabled={!coordTracking(s)} className="tracking-confirmed-row" onClick={() => onFocus(s)}><MapPin /><span>{textApi(s.element_id)}: <PunctBanda banda={s["banda_inainte"]} legenda={legenda} /> {numar(s.scor_inainte)} → <PunctBanda banda={s["banda_dupa"]} legenda={legenda} /> {numar(s.scor_dupa)}</span></Button></li>)}</ul>
  </section>;
}
