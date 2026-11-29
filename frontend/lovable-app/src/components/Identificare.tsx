import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bandaElement, dataLizibila, motiveElement, proportieScor, scorLizibil, sursaGis, tipLizibil, type Legenda } from "@/lib/gis";
import { numar, valoare, type Obiect } from "@/lib/rapoarte";
import { NOTA_TREAPTA, predictieSlaba } from "@/lib/etichete";

export default function Identificare({ el, detalii, selectedId, loading, error, legenda, onInchide, onVerifica, verificareBusy, verificareEroare, verificare, stergere }: {
  el: Obiect | null; detalii: Obiect | null; selectedId: string | null; loading: boolean; error: string | null; legenda: Legenda | null;
  onInchide: () => void; onVerifica: () => void; verificareBusy: boolean; verificareEroare: string | null; verificare?: ReactNode; stergere?: ReactNode;
}) {
  const close = useRef<HTMLButtonElement>(null);
  const [motiveDeschise, setMotiveDeschise] = useState(true);
  useEffect(() => {
    const previous = document.activeElement;
    close.current?.focus();
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus(); };
  }, [selectedId]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !(e.target instanceof Element && e.target.closest('[role="dialog"]'))) onInchide(); }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [onInchide]);
  const p = el ?? {};
  const banda = bandaElement(p, legenda);
  const motive = motiveElement(detalii?.motive);
  const slaba = predictieSlaba(p.predictie);
  return <aside role="complementary" aria-label="Identificare element" className="gis-identification">
    <div className="gis-panel-heading"><h2 className="font-display font-semibold">Identificare</h2><Button ref={close} size="icon" variant="ghost" aria-label="Închide Identificare" onClick={onInchide}><X /></Button></div>
    <div className="space-y-4 p-4">
      {!el && !loading && <p>Elementul nu există în model la data activă.</p>}
      <table className="gis-identify-table"><tbody>
        <tr><th>ID</th><td><span className="font-mono">{p.element_id == null ? selectedId ?? "—" : String(p.element_id)}</span>{p["verificat_om"] === true && <span className="human-check" aria-label="Verificat de om">✓</span>}</td></tr>
        <tr><th>Tip</th><td>{tipLizibil(p.tip_element)}</td></tr>
        <tr><th>Sursă</th><td>{valoare(p["eticheta_origine"])}</td></tr>
        <tr><th>Acuratețe</th><td><div className="gis-accuracy" role="meter" aria-label="Acuratețe" aria-valuemin={0} aria-valuemax={1} aria-valuenow={proportieScor(p.scor)} aria-valuetext={`${banda.text}, ${scorLizibil(p.scor)}`} style={{ "--accuracy-color": banda.culoare, "--accuracy-width": `${proportieScor(p.scor) * 100}%` } as CSSProperties}><span /></div><span>{banda.text} · {scorLizibil(p.scor)}</span></td></tr>
        <tr><th>Cum a fost localizat</th><td>{sursaGis(p["sursa_locatie"])}</td></tr>
        <tr><th>Ultima verificare</th><td>{dataLizibila(p.ultima_verificare)}</td></tr>
        <tr><th>Verificat de om</th><td>{p["verificat_om"] === true ? <span><span className="human-check" aria-hidden="true">✓</span>Da, la {dataLizibila(p["verificat_om_data"])}</span> : "Nu"}</td></tr>
      </tbody></table>
      {slaba && <p className="flex flex-wrap gap-2"><span className="semn-extractie semn-predictie-slaba">predicție slabă</span>{slaba.treapta != null && <span title={NOTA_TREAPTA}>treapta {slaba.treapta}</span>}</p>}
      <section className="border-t pt-3"><Button variant="ghost" className="w-full justify-between px-0" aria-expanded={motiveDeschise} onClick={() => setMotiveDeschise((v) => !v)}>De ce?</Button>
        {motiveDeschise && <>{loading ? <p role="status">Se încarcă…</p> : error ? <p role="alert" className="text-destructive">{error}</p> : !motive.length ? <p>—</p> : <ul className="space-y-3">{motive.map((m, i) => <li key={i} className="border-b pb-2"><time className="text-muted-foreground">{dataLizibila(m.data)}</time><p>{valoare(m.text)}</p><p className="font-mono">Efect pe scor: {typeof m["efect"] === "number" && Number.isFinite(m["efect"]) ? `${m["efect"] > 0 ? "+" : ""}${numar(m["efect"])}` : "—"}</p></li>)}</ul>}</>}
      </section>
      {verificare}
    </div>
    <div className="gis-identification-actions"><div className="flex flex-wrap gap-2"><Button className="h-auto min-h-10 flex-1 whitespace-normal" disabled={verificareBusy || p["verificat_om"] === true || !el} onClick={onVerifica}><Check />{verificareBusy ? "Se trimite…" : p["verificat_om"] === true ? "Deja verificat de om" : "Marchează verificat de om"}</Button>{stergere}</div>
      {verificareEroare && <p role="alert" className="break-words text-destructive">{verificareEroare}</p>}
    </div>
  </aside>;
}
