import { Button } from "@/components/ui/button";
import { numar, valoare, type Obiect } from "@/lib/rapoarte";
const SCHIMBARI = new Set(["adaugat", "actualizat", "predictie", "neaplicat", "conflict", "retras", "scos_din_uz", "de_verificat"]);


export default function Schimbari({ rezultat, onVezi, compact = false }: { rezultat: Obiect; onVezi: (id: string) => void; compact?: boolean }) {
  const rows = Array.isArray(rezultat.schimbari) ? rezultat.schimbari.filter((r: unknown) => r && typeof r === "object") : [];
  const mods = Array.isArray(rezultat.modificari) ? rezultat.modificari.filter((r: unknown) => r && typeof r === "object") : [];
  return <section className="space-y-3 border-t pt-5">
    <h3 className="font-display text-lg font-semibold">Schimbări în rețea</h3>
    {rows.length ? <div className="overflow-x-auto"><table className={`w-full text-left text-sm ${compact ? "min-w-[430px]" : "min-w-[620px]"}`}>
      <thead className="border-b text-xs text-muted-foreground"><tr><th className="p-2">Element</th><th className="p-2">Schimbare</th><th className="p-2">scor înainte → după</th><th className="p-2">de ce</th></tr></thead>
      <tbody>{rows.map((row: Obiect, i: number) => <tr key={i} className="border-b align-top">
        <td className="p-2">{row.element_id != null ? <Button variant="link" size="sm" className="h-auto p-0 font-mono" onClick={() => onVezi(String(row.element_id))}>{String(row.element_id)}</Button> : "—"}</td>
        <td className="p-2"><span className={`change-badge ${SCHIMBARI.has(row.ce) ? `change-${row.ce}` : ""}`}>{valoare(row.ce)}</span></td>
        <td className="whitespace-nowrap p-2 font-mono">{numar(row.scor_inainte)} → {numar(row.scor_dupa)}</td>
        <td className="max-w-80 break-words p-2">{valoare(row.de_ce)}</td>
      </tr>)}</tbody>
    </table></div> : <p className="text-sm text-muted-foreground">{compact ? "—" : "— (motorul nu a întors încă lista schimbărilor)"}</p>}
    {!compact && !rows.length && mods.length > 0 && <div className="space-y-2">
      <h4 className="text-sm font-semibold">Modificări</h4>
      {mods.map((m: Obiect, i: number) => <div key={i} className="flex flex-wrap items-center gap-3 border-b py-2 text-sm">
        {m.element_id != null ? <Button variant="link" size="sm" onClick={() => onVezi(String(m.element_id))} className="h-auto p-0 font-mono">{String(m.element_id)}</Button> : "—"}
        <span className="change-badge">{valoare(m.nivel)}</span><span>scor {numar(m.scor)}</span>
      </div>)}
    </div>}
  </section>;
}

