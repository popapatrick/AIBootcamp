import { useState } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pas } from "@/components/Raport";
import Schimbari from "@/components/Schimbari";
import PrototipBanner from "@/components/PrototipBanner";
import { pasiOrdonati, valoare, type Obiect } from "@/lib/rapoarte";
import type { HartaApi } from "@/hooks/use-clic-harta";
import type { Loc } from "@/lib/actiuni";

export type PanelProps = {
  harta: HartaApi;
  readOnly?: boolean;
  data: string;
  onSucces: (rezultat: Obiect, data: string) => Promise<unknown>;
  onVezi: (id: string) => void;
  onInchide: (pastreazaOverlay?: boolean) => void;
};

export function Coordonate({ loc }: { loc: Loc | null }) {
  return <p className="font-mono text-xs">{loc ? `${loc.lat.toFixed(6)}, ${loc.lon.toFixed(6)}` : "— (fă clic pe hartă)"}</p>;
}

export function RezultatActiune({ err, rez, mesaj, onVezi }: {
  err: { mesaj: string; detaliu?: string | undefined } | null; rez: Obiect | null; mesaj: string | null; onVezi: (id: string) => void;
}) {
  const [pipeline, setPipeline] = useState(false);
  return <div className="space-y-2">
    {err && <div role="alert" className="rounded border border-destructive p-2 text-destructive">
      <p className="font-semibold">{err.mesaj}</p>{err.detaliu && <p className="mt-1 break-words text-[11px]">{err.detaliu}</p>}
    </div>}
    {rez && <>
      <PrototipBanner rezultat={rez} />
      <p className="flex items-center gap-1"><Check className="size-4 text-net-green" />Eveniment <b className="font-mono">{valoare(rez.event_id)}</b> · decizie <b>{valoare(rez.decizie)}</b></p>
      {mesaj && <p role="status" className="rounded bg-muted p-2 font-semibold">{mesaj}</p>}
      <Button size="sm" variant="outline" onClick={() => setPipeline((v) => !v)} aria-expanded={pipeline}>
        {pipeline ? <ChevronUp /> : <ChevronDown />}{pipeline ? "Ascunde procesarea" : "Arată procesarea"}
      </Button>
      {pipeline && <div role="region" aria-label="Procesarea raportului" className="space-y-2">
        {pasiOrdonati(rez).map((p, i) => <Pas key={`${p.nume}-${i}`} pas={p} />)}
        <Schimbari rezultat={rez} onVezi={onVezi} />
      </div>}
    </>}
  </div>;
}
