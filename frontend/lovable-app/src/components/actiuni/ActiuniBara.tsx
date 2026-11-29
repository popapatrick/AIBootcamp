import { useState } from "react";
import { Home, Route as RouteIcon, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import RacordarePanel from "./RacordarePanel";
import FireMutatePanel from "./FireMutatePanel";
import TraseuPanel from "./TraseuPanel";
import type { PanelProps } from "./RezultatActiune";

const MODURI = [
  { k: "racordare", label: "Cerere racordare casă", icon: Home },
  { k: "fire", label: "Fire mutate", icon: Shuffle },
  { k: "traseu", label: "Generează traseu ultima oră", icon: RouteIcon },
] as const;
type Mod = (typeof MODURI)[number]["k"];

export default function ActiuniBara({ readOnly, ...props }: Omit<PanelProps, "onInchide"> & { readOnly: boolean }) {
  const [mod, setMod] = useState<Mod | null>(null);
  const [ramas, setRamas] = useState(false);
  const inchide = (pastreaza = false) => { setMod(null); setRamas(pastreaza); if (!pastreaza) props.harta.setOverlay(null); };
  const Panel = readOnly ? null : mod === "racordare" ? RacordarePanel : mod === "fire" ? FireMutatePanel : mod === "traseu" ? TraseuPanel : null;
  return <div className="pointer-events-none absolute bottom-3 right-3 top-12 z-[1002] items-end flex w-80 max-w-[calc(100%-1.5rem)] flex-col gap-2 text-xs">
    <div role="group" aria-label="Acțiuni pe hartă" className="pointer-events-auto flex flex-wrap gap-1 rounded-md bg-card/95 p-1 shadow">
      {MODURI.map((m) => <Button key={m.k} size="sm" variant={mod === m.k ? "default" : "outline"} aria-pressed={mod === m.k}
        disabled={readOnly || mod != null && mod !== m.k} onClick={() => { if (readOnly) return; if (mod === m.k) inchide(); else { setRamas(false); setMod(m.k); } }}
        className="h-auto whitespace-normal py-1 text-xs"><m.icon />{m.label}</Button>)}
      {ramas && !mod && <Button size="sm" variant="ghost" onClick={() => inchide()}>Șterge traseul</Button>}
    </div>
    {readOnly && <p className="rounded-md bg-card/95 px-2 py-1 text-muted-foreground">Disponibil doar în scenariul normal</p>}
    {Panel && <div className="pointer-events-auto min-h-0 overflow-y-auto rounded-md border bg-card p-3 shadow-lg">
      <Panel {...props} readOnly={readOnly} onInchide={inchide} />
    </div>}
  </div>;
}
