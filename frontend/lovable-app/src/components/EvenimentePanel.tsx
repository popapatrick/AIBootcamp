import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import EvenimentBadge from "@/components/EvenimentBadge";
import { numar, valoare } from "@/lib/rapoarte";
import { textApi } from "@/lib/standardizare";
import { dataEveniment, etichetaEveniment, schimbariEveniment } from "@/lib/timeline";
import { grupEveniment, type Eveniment } from "@/lib/scenarii";

const Intrare = memo(function Intrare({ eveniment: e, index, onAlege, onExplica }: {
  eveniment: Eveniment; index: number; onAlege: (index: number, scroll?: boolean) => void; onExplica: (index: number) => void;
}) {
  const schimbari = schimbariEveniment(e);
  const grup = grupEveniment(e);
  return <article data-event-index={index} className="event-entry">
    <Button variant="ghost" onClick={() => onAlege(index, true)} className="event-entry-button">
      <span className="flex w-full flex-wrap items-center gap-1.5">
        <time className="font-mono text-xs font-semibold">{dataEveniment(e) ?? "—"}</time>
        <span className={`change-badge event-type ${grup ? `scenario-${grup}` : ""}`}>{etichetaEveniment(e)}</span>
        <EvenimentBadge eveniment={e} />
        {e["eronat_prototip"] === true && <span className="change-badge event-error">eronat în prototip</span>}
      </span>
      <span className="block w-full truncate font-semibold" title={textApi(e.rezumat)}>{textApi(e.rezumat)}</span>
      <span className="block w-full space-y-0.5 font-mono text-[11px] font-normal">
        {schimbari.length ? schimbari.slice(0, 3).map((s, i) => <span key={i} className="block truncate">{s.element_id == null ? "—" : String(s.element_id)}: {numar(s.scor_inainte)} → {numar(s.scor_dupa)}</span>) : "—"}
        {schimbari.length > 3 && <span className="block text-muted-foreground">+{schimbari.length - 3}</span>}
      </span>
    </Button>
    <Button variant="link" size="sm" onClick={() => { onAlege(index, true); onExplica(index); }} className="mx-3 h-7 p-0 text-xs">De ce?</Button>
  </article>;
});

export default memo(function EvenimentePanel({ evenimente, selectie, onActiv, onExplica, disabled = false, manual = false }: {
  evenimente: Eveniment[]; selectie: { index: number; key: number };
  onActiv: (e: Eveniment | null, index: number) => void; onExplica: (e: Eveniment) => void; disabled?: boolean; manual?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const active = useRef(-1);
  const cards = useRef<HTMLElement[]>([]);
  const visible = useRef(new Set<HTMLElement>());
  const selectionRef = useRef(selectie.index);
  selectionRef.current = selectie.index;
  const callbacks = useRef({ onActiv, onExplica, disabled });
  callbacks.current = { onActiv, onExplica, disabled };
  const alege = useCallback((index: number, scroll = false, notify = true) => {
    const e = evenimente[index];
    if (!e || callbacks.current.disabled) return;
    const previous = cards.current[active.current];
    const next = cards.current[index];
    if (index !== active.current) {
      previous?.classList.remove("activ"); previous?.removeAttribute("aria-current");
      next?.classList.add("activ"); next?.setAttribute("aria-current", "true");
      active.current = index;
      if (notify) callbacks.current.onActiv(e, index);
    } else if (manual && notify) {
      callbacks.current.onActiv(e, index);
    }
    const root = panel.current;
    if (scroll && root && next) root.scrollTo({ top: next.offsetTop - root.clientHeight / 2 + next.offsetHeight / 2, behavior: "instant" });
  }, [evenimente, manual]);
  const explica = useCallback((index: number) => {
    const e = evenimente[index];
    if (e && !callbacks.current.disabled) callbacks.current.onExplica(e);
  }, [evenimente]);
  // These memoized cards receive no active state; scrolling changes only two DOM classes.
  const entries = useMemo(() => evenimente.map((e, i) => <Intrare key={`${e.event_id ?? "event"}-${e.data}-${i}`} eveniment={e} index={i} onAlege={alege} onExplica={explica} />), [evenimente, alege, explica]);
  useEffect(() => {
    const root = panel.current;
    if (!root) return;
    cards.current = Array.from(root.querySelectorAll<HTMLElement>("[data-event-index]"));
    cards.current.forEach((card) => { card.classList.remove("activ"); card.removeAttribute("aria-current"); });
    active.current = -1;
    visible.current.clear();
    // Vertical root margins must use pixels: percentages resolve against root width.
    const observeCenter: IntersectionObserverCallback = (changes) => {
      changes.forEach((entry) => {
        const card = entry.target as HTMLElement;
        if (entry.isIntersecting) visible.current.add(card); else visible.current.delete(card);
      });
      const center = root.getBoundingClientRect().top + root.clientHeight / 2;
      const card = [...visible.current].sort((a, b) => {
        const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        return Math.abs((ra.top + ra.bottom) / 2 - center) - Math.abs((rb.top + rb.bottom) / 2 - center);
      }).at(0);
      if (card) alege(Number(card.dataset["eventIndex"]));
    };
    let observer: IntersectionObserver | null = null;
    const observe = () => {
      observer?.disconnect(); visible.current.clear();
      const margin = Math.max(0, root.clientHeight / 2 - 1);
      observer = new IntersectionObserver(observeCenter, { root, rootMargin: `-${margin}px 0px -${margin}px 0px`, threshold: 0 });
      cards.current.forEach((card) => observer?.observe(card));
    };
    if (!manual) observe();
    const resize = new ResizeObserver(() => {
      const margin = Math.max(0, root.clientHeight / 2 - 30);
      root.style.setProperty("--event-edge-space", `${margin}px`);
      alege(active.current < 0 ? selectionRef.current : active.current, true, !manual);
      if (!manual) observe();
    });
    resize.observe(root);
    return () => { observer?.disconnect(); resize.disconnect(); };
  }, [evenimente, alege, manual]);
  useEffect(() => { alege(selectie.index, true, !manual); }, [selectie, alege, disabled, manual]);
  return <aside className="event-sidebar border-l bg-card" aria-label="Evenimente">
    <div className="flex h-11 shrink-0 items-center justify-between border-b px-3">
      <h2 className="font-display text-sm font-semibold">Evenimente</h2><span className="font-mono text-xs text-muted-foreground">{evenimente.length}</span>
    </div>
    <div ref={panel} role="region" aria-label="Lista evenimentelor" tabIndex={0} aria-busy={disabled} className="event-scroll" onKeyDown={(event) => {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      alege(Math.max(0, Math.min(evenimente.length - 1, active.current + (event.key === "ArrowDown" ? 1 : -1))), true);
    }}>
      {evenimente.length ? entries : <p className="p-3 text-xs text-muted-foreground">—</p>}
    </div>
  </aside>;
});
