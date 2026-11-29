import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { actiuneApi, corpStergere, poateSterge } from "@/lib/tracking";
import { textApi } from "@/lib/standardizare";
import type { Obiect } from "@/lib/rapoarte";

export default function StergereElement({ el, base, onSters }: { el: Obiect | null; base: string; onSters: (r: Obiect) => Promise<void> }) {
  const [open, setOpen] = useState(false), [motiv, setMotiv] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const cancel = useRef<HTMLButtonElement>(null), request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const change = (next: boolean) => { if (!next) { request.current?.abort(); setBusy(false); } setOpen(next); };
  const sterge = async () => {
    if (!poateSterge(el) || el?.element_id == null || busy) return;
    const controller = new AbortController(); request.current = controller;
    setBusy(true); setError(null);
    const r = await actiuneApi(base, `/element/${encodeURIComponent(String(el.element_id))}/stergere`, corpStergere(motiv), controller.signal);
    if (controller.signal.aborted) return;
    if (!r.ok) { setError(r.mesaj); setBusy(false); return; }
    setOpen(false); setBusy(false); await onSters(r.rezultat);
  };
  if (!poateSterge(el)) return null;
  return <><Button variant="outline" className="text-destructive border-destructive/40" disabled={busy} onClick={() => { setMotiv(""); setError(null); setOpen(true); }}><Trash2 />Șterge</Button>
    <Dialog open={open} onOpenChange={change}><DialogPortal><DialogOverlay className="deletion-overlay" /><DialogPrimitive.Content className="deletion-dialog" onOpenAutoFocus={(e) => { e.preventDefault(); cancel.current?.focus(); }}>
      <DialogTitle>Șterge elementul</DialogTitle><DialogDescription>{el?.["stergere_n"] === 1 ? "Se va șterge 1 element." : <>Se vor șterge <strong>{textApi(el?.["stergere_n"])}</strong> elemente.</>}</DialogDescription>
      <label className="space-y-1"><span>Motiv (opțional)</span><textarea className="tracking-input min-h-24" value={motiv} onChange={(e) => setMotiv(e.target.value)} disabled={busy} /></label>
      {error && <p role="alert" className="text-destructive break-words">{error}</p>}
      <div className="flex justify-end gap-2"><Button ref={cancel} variant="outline" onClick={() => change(false)}>Anulează</Button><Button variant="destructive" disabled={busy} onClick={() => void sterge()}><Trash2 />{busy ? "Se șterge…" : "Șterge"}</Button></div>
    </DialogPrimitive.Content></DialogPortal></Dialog>
  </>;
}
