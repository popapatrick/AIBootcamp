import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Decizie } from "@/lib/decizii";
import type { Obiect } from "@/lib/rapoarte";

export default function Verificare({ el, busy, readOnly, onDecide, feedback }: {
  el: Obiect; busy: boolean; readOnly: boolean;
  onDecide: (decizie: Decizie, motiv: string) => void;
  feedback?: ReactNode;
}) {
  const [motiv, setMotiv] = useState("");
  useEffect(() => { setMotiv(""); }, [el.id]);
  if (el.nivel !== "predictie" || el.confirmat_de === "om" || el["verificat_om"] === true) return null;
  return <section className="mt-3 space-y-2 border-y py-3">
    <h3 className="font-semibold">Verificare în teren</h3>
    <label htmlFor="decision-reason" className="block">Motiv (opțional)</label>
    <textarea id="decision-reason" value={motiv} onChange={(e) => setMotiv(e.target.value)} disabled={busy || readOnly} rows={2} className="w-full rounded-md border bg-background p-2 text-xs" />
    <div className="flex flex-col gap-2">
      <Button size="sm" className="h-auto min-h-8 whitespace-normal" disabled={busy || readOnly || el.id == null} onClick={() => onDecide("accepta", motiv)}><Check />Acceptă (verificat în teren)</Button>
      <Button size="sm" variant="outline" disabled={busy || readOnly || el.id == null} onClick={() => onDecide("respinge", motiv)}><X />Respinge</Button>
    </div>
    {busy && <p role="status" className="text-muted-foreground">Se înregistrează…</p>}
    {el.id == null && <p className="text-muted-foreground">ID predicție: —</p>}
    {feedback}
  </section>;
}
