import { useEffect } from "react";
import { Check, FastForward, Pause, Play, RotateCcw, Route } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ECHIPE, textApi } from "@/lib/standardizare";
import { lungimeTracking, minuteTracking, puncteGps, turaAplicata } from "@/lib/tracking";
import type { TrackingController } from "@/hooks/use-tracking";

export default function TrackingPanel({ tracking: t }: { tracking: TrackingController }) {
  useEffect(() => { const c = new AbortController(); void t.refresh(c.signal); return () => c.abort(); }, [t.refresh]);
  return <aside className="tracking-panel" role="complementary" aria-label="Tracking echipe">
    <div className="gis-panel-heading"><h2 className="font-semibold">Tracking echipe</h2><Route aria-hidden="true" className="size-4" /></div>
    <div className="space-y-4 p-3">
      <div role="group" aria-label="Echipa pentru tracking" className="flex flex-wrap gap-1">{ECHIPE.map((e) => <Button key={e.sursa} size="sm" variant={t.echipa === e.sursa ? "default" : "outline"} aria-pressed={t.echipa === e.sursa} disabled={!!t.busy} onClick={() => t.setEchipa(e.sursa)}>{t.echipa === e.sursa && <Check />}{e.text}</Button>)}</div>
      <label className="block space-y-1"><span>Seed</span><input className="tracking-input" value={t.seed} onChange={(e) => t.setSeed(e.target.value)} disabled={!!t.busy} /></label>
      <Button className="w-full" disabled={!!t.busy} onClick={() => void t.genereaza()}><Route />{t.busy === "generare" ? "Se generează…" : "Generează tură"}</Button>
      <label className="block space-y-1"><span>Ture</span><select className="tracking-input" value={t.tura?.["tura_id"] == null ? "" : String(t.tura["tura_id"])} disabled={!!t.busy} onChange={(e) => { const tour = t.ture.find((r) => String(r["tura_id"]) === e.target.value); if (tour) t.select(tour); }}>
        <option value="">—</option>{t.ture.map((r, i) => <option key={`${r["tura_id"] ?? i}-${i}`} value={r["tura_id"] == null ? "" : String(r["tura_id"])}>{textApi(r["echipa_eticheta"])} · {textApi(r.data)} · {minuteTracking(r.durata_min)} · {turaAplicata(r) ? "Aplicată" : "Neaplicată"}</option>)}
      </select></label>
      {t.tura && <>
        <section className="border-t pt-3 space-y-2" aria-label="Tura selectată"><h3 className="font-semibold">{textApi(t.tura["echipa_eticheta"])}</h3><span className="field-badge field-lipsa">{turaAplicata(t.tura) ? "Aplicată" : "Neaplicată"}</span><p>{minuteTracking(t.tura.durata_min)} · {lungimeTracking(t.tura["lungime_m"])} · {Array.isArray(t.tura.puncte) ? t.tura.puncte.length : "—"} puncte</p></section>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Redare tură"><Button size="sm" disabled={!!t.busy || t.completed || !puncteGps(t.tura).length} onClick={t.running ? t.pauza : t.porneste}>{t.running ? <Pause /> : <Play />}{t.running ? "Pauză" : t.secunde > 0 && !t.completed ? "Reia" : "Pornește"}</Button><Button variant="outline" size="sm" disabled={!!t.busy} onClick={t.dinNou}><RotateCcw />Din nou</Button><Button variant="outline" size="sm" disabled={!!t.busy || t.completed} onClick={t.sfarsit}><FastForward />Sari la sfârșit</Button></div>
        <div className="space-y-2"><span>Viteză</span><div role="group" aria-label="Viteza turei" className="flex gap-1">{[30, 60, 120].map((v) => <Button size="sm" variant={v === t.viteza ? "default" : "outline"} aria-pressed={v === t.viteza} key={v} onClick={() => t.setViteza(v)}>x{v}</Button>)}</div></div>
        <progress className="tracking-progress w-full" aria-label="Progresul turei" max={Math.max(1, t.duration)} value={t.secunde} /><p role="status">{t.completed ? "Tură încheiată" : `${minuteTracking(t.secunde / 60)} / ${minuteTracking(t.duration / 60)}`}</p>
        <Button className="w-full" disabled={!t.completed || !!t.busy || t.tura["tura_id"] == null || turaAplicata(t.tura)} onClick={() => void t.aplica()}><Check />{t.busy === "aplicare" ? "Se aplică…" : "Aplică în model"}</Button>
      </>}
      {t.error && <p role="alert" className="text-destructive break-words">{t.error}</p>}
    </div>
  </aside>;
}
