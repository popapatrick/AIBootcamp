import { useState } from "react";
import { Button } from "@/components/ui/button";
import { analizaHarta, cautareStrada, idCandidat, indiciiStrada, listaObiecte, lungimeFereastra, metodaFereastra } from "@/lib/explicatii-harta";
import { textApi } from "@/lib/standardizare";
import { obiect, type Obiect } from "@/lib/rapoarte";

export function FisaStrada({ pas: s }: { pas: Obiect }) {
  const clue = indiciiStrada(s), length = lungimeFereastra(s);
  const candidates = listaObiecte(s["candidati"]), chosen = idCandidat(s["ales"]);
  const others = candidates.map(idCandidat).filter((id) => id !== chosen);
  return <section className="event-sheet-section" aria-label="Căutare pe stradă"><h3>Căutare pe stradă</h3>
    {clue != null && <p>Indiciu: {clue}</p>}
    {(length != null || s["precizie_m"] != null) && <p>{length != null && <>Fereastră {length} m ({metodaFereastra(s["metoda"])})</>}{s["precizie_m"] != null && <> · ±{textApi(s["precizie_m"])} m</>}</p>}
    {Array.isArray(s["candidati"]) && <p>{candidates.length ? <>{candidates.length} stâlpi găsiți; {chosen !== "—" ? <>ales {chosen}, alternative {others.join(", ") || "—"}</> : "fără alegere, de verificat"}</> : "Niciun element în fereastră"}</p>}
  </section>;
}
export function FisaAnaliza({ pas: s }: { pas: Obiect }) {
  const [more, setMore] = useState(false);
  const explanations = Array.isArray(s["explicatie"]) ? s["explicatie"] : [];
  const chosen = obiect(s["ales"]);
  const poles = (v: unknown) => Array.isArray(v) ? v.map((p) => typeof p === "object" ? textApi(obiect(p)["numar"] ?? obiect(p).element_id) : textApi(p)).join(", ") || "—" : textApi(v);
  return <section className="event-sheet-section" aria-label="Analiza hărții"><h3>Analiza hărții</h3>
    {(more ? explanations : explanations.slice(0, 3)).map((e: unknown, i: number) => <p key={i}>{textApi(e)}</p>)}
    {explanations.length > 3 && <Button variant="link" size="sm" onClick={() => setMore((m) => !m)} aria-expanded={more}>{more ? "mai puțin" : "mai mult"}</Button>}
    <p>Lungime: {textApi(chosen["lungime_m"])} m</p><p>Pe: {Array.isArray(chosen["strazi"]) ? chosen["strazi"].map(textApi).join(", ") || "—" : "—"}</p>
    {s["stalpi_noi"] != null && <p>Stâlpi noi: {poles(s["stalpi_noi"])}</p>}
    {s["stalpi_reutilizati"] != null && <p>Stâlpi refolosiți: {poles(s["stalpi_reutilizati"])}</p>}
    {s["bransament_m"] != null && <p>Branșament: {textApi(s["bransament_m"])} m</p>}
    {listaObiecte(s["alternative"]).map((a, i) => <p key={i}>Alternativă: {textApi(a.motiv)}</p>)}
  </section>;
}
export default function FiseHarta({ rezultat }: { rezultat: Obiect }) {
  const street = cautareStrada(rezultat), analysis = analizaHarta(rezultat);
  return <>{street && <FisaStrada pas={street} />}{analysis && <FisaAnaliza pas={analysis} />}</>;
}
