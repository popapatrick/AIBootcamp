import { Pas } from "@/components/Raport";
import Schimbari from "@/components/Schimbari";
import { pasiOrdonati, type Obiect } from "@/lib/rapoarte";
import { dataEveniment } from "@/lib/timeline";

export default function EvenimentDeCe({ eveniment, onVezi }: { eveniment: Obiect; onVezi: (id: string) => void }) {
  const pasi = pasiOrdonati(eveniment);
  return <div className="space-y-3 p-3" role="region" aria-label="Procesarea evenimentului">
    <p className="font-mono text-xs">{dataEveniment(eveniment) ?? "—"} · {eveniment.event_id ?? "—"}</p>
    {pasi.length ? pasi.map((pas, i) => <Pas key={`${pas.nume}-${i}`} pas={pas} context="eveniment" />) : <p className="text-xs text-muted-foreground">—</p>}
    <Schimbari rezultat={eveniment} onVezi={onVezi} compact />
  </div>;
}
