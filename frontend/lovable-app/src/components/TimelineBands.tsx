import { Button } from "@/components/ui/button";
import { GRUPURI, grupEveniment, pozitiiMarcaje, type Eveniment } from "@/lib/scenarii";

export default function TimelineBands({ evenimente, data, onAlege }: {
  evenimente: Eveniment[]; data: string; onAlege: (e: Eveniment) => void;
}) {
  const first = evenimente.at(0), last = evenimente.at(-1);
  if (!first || !last) return null;
  return <div className="w-full space-y-1.5 border-t pt-2" aria-label="Cazuri scenariu extrem">
    {GRUPURI.map((g) => {
      const events = evenimente.filter((e) => grupEveniment(e) === g.key);
      if (!events.length) return null;
      const count = events.filter((e) => e.data.slice(0, 10) <= data).length;
      const positions = pozitiiMarcaje(events, first.data, last.data);
      return <section key={g.key} className={`scenario-band scenario-${g.key}`} aria-label={g.label}>
        <div className="flex items-center justify-between gap-2 text-xs"><h3 className="font-semibold">{g.label}</h3>
          <span>{g.key === "val_apeluri" ? `${count}/${events.length} apeluri` : `${count}/${events.length} pași`}</span>
        </div>
        <div className="timeline-band-axis">
          {events.map((e, i) => <Button key={`${e.event_id}-${e.data}-${i}`} variant="ghost" size="icon" onClick={() => onAlege(e)}
            aria-label={`${g.label}, pas ${i + 1}, ${e.data.slice(0, 10)}`} title={`${e.data.slice(0, 10)} · ${e.eticheta} · ${e.rezumat ?? "—"}`}
            className={`timeline-marker ${e.data.slice(0, 10) <= data ? "past" : ""}`}
            style={{ left: `${positions[i] ?? 0}%` }}><span>{i + 1}</span></Button>)}
        </div>
      </section>;
    })}
  </div>;
}
