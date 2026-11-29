import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, List, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { axaTimp, culoareEfect, efectEveniment } from "@/lib/axa-timp";
import { azi, type Eveniment } from "@/lib/scenarii";
import { dataEveniment, etichetaEveniment } from "@/lib/timeline";
import type { Legenda } from "@/lib/gis";
import EvenimentePanel from "@/components/EvenimentePanel";

export default function TimelineOrizontal({ evenimente, activ, selectie, onActiv, onExplica, legenda, disabled }: { evenimente: Eveniment[]; activ: Eveniment | null; selectie: { index: number; key: number }; onActiv: (e: Eveniment | null, index: number) => void; onExplica: (e: Eveniment) => void; legenda: Legenda | null; disabled: boolean }) {
  const [list, setList] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const buttons = useRef(new Map<number, HTMLButtonElement>());
  const index = evenimente.indexOf(activ as Eveniment);
  const axis = useMemo(() => axaTimp(evenimente, azi()), [evenimente]);
  const select = (i: number, focus = false) => { const e = evenimente[i]; if (!e || disabled) return; onActiv(e, i); if (focus) buttons.current.get(i)?.focus({ preventScroll: true }); };
  useEffect(() => {
    const button = buttons.current.get(index), r = root.current;
    if (r && button) r.scrollTo({ left: Math.max(0, button.offsetLeft - r.clientWidth / 2 + 18), behavior: "instant" });
  }, [index, evenimente, selectie.key]);
  useEffect(() => { const close = (e: KeyboardEvent) => { if (e.key === "Escape") setList(false); }; window.addEventListener("keydown", close); return () => window.removeEventListener("keydown", close); }, []);
  useEffect(() => {
    const r = root.current;
    if (!r) return;
    const wheel = (e: WheelEvent) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); r.scrollLeft += e.deltaY; } };
    r.addEventListener("wheel", wheel, { passive: false });
    return () => r.removeEventListener("wheel", wheel);
  }, []);
  return <section className="horizontal-timeline" aria-label="Evenimente">
    <div className="timeline-heading"><h2 className="font-semibold">Evenimente <span className="text-muted-foreground">{evenimente.length}</span></h2><span className="timeline-range">1 aug. 2026 — azi</span><div className="ml-auto flex gap-1"><Button variant="ghost" size="icon" aria-label="Evenimentul anterior" disabled={disabled || index <= 0} onClick={() => select(index - 1)}><ChevronLeft /></Button><Button variant="ghost" size="icon" aria-label="Evenimentul următor" disabled={disabled || index >= evenimente.length - 1} onClick={() => select(index + 1)}><ChevronRight /></Button><Button variant="outline" size="sm" aria-expanded={list} onClick={() => setList((v) => !v)}><List />Listă</Button></div></div>
    <div ref={root} role="region" tabIndex={0} aria-label="Axa timpului" className="timeline-scroll" aria-busy={disabled}
      onKeyDown={(e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); select(Math.max(0, Math.min(evenimente.length - 1, index + (e.key === "ArrowRight" ? 1 : -1))), e.target !== e.currentTarget); } }}>
      <div className="timeline-track" style={{ width: axis.width }}><div className="timeline-rule" />
        {axis.months.map((m) => <span className="timeline-month" key={m.label} style={{ left: m.x }}>{m.label}</span>)}
        <span className="timeline-now" style={{ left: axis.endX }}>acum</span>
        {evenimente.map((e, i) => <Button key={`${e.event_id ?? i}-${i}`} ref={(el) => { if (el) buttons.current.set(i, el); else buttons.current.delete(i); }} variant="ghost" size="icon" disabled={disabled} className={`timeline-point ${i === index ? "active" : ""}`} style={{ left: axis.positions[i], "--event-color": culoareEfect(e, legenda) } as CSSProperties} aria-current={i === index ? "true" : undefined} aria-label={`${dataEveniment(e) ?? "—"} · ${etichetaEveniment(e)}`} title={`${dataEveniment(e) ?? "—"} · ${etichetaEveniment(e)}`} onClick={() => select(i)}><span aria-hidden="true" className={`timeline-shape effect-${efectEveniment(e)}`}>{efectEveniment(e) === "verificat_om" ? "✓" : ""}</span></Button>)}
      </div>
    </div>
    {list && <div className="timeline-list"><div className="gis-panel-heading"><h2 className="font-semibold">Lista evenimentelor</h2><Button variant="ghost" size="icon" aria-label="Închide lista evenimentelor" onClick={() => setList(false)}><X /></Button></div><EvenimentePanel evenimente={evenimente} selectie={{ index, key: selectie.key }} onActiv={(e, i) => { onActiv(e, i); }} onExplica={(e) => onExplica(e)} disabled={disabled} manual /></div>}
  </section>;
}
