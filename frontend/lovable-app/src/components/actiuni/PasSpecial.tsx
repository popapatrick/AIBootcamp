import { min1 } from "@/lib/actiuni";
import { campuriPas, numePas, obiect, valoare, type Obiect } from "@/lib/rapoarte";

/** Afișare lizibilă pentru pasul `potrivire` cu status `zona` și pentru pasul `trace`; null = afișare standard. */
export function PasSpecial({ pas }: { pas: Obiect }) {
  const r = campuriPas(pas);
  if (numePas(pas) === "potrivire" && r.status === "zona") return <p className="mt-3 text-sm">
    Zonă: {min1(r.elemente)} elemente în {min1(r.raza_m)} m, motiv {valoare(r.motiv_mutare)}{r.trunchiat === true ? " (limitat)" : ""}
  </p>;
  if (numePas(pas) !== "trace") return null;
  if (r.status === "fara_opriri") return <p className="mt-3 text-sm">Nicio oprire detectată, locația nu se poate deduce</p>;
  const a = obiect(r.alegere), s = obiect(r.strada);
  const opriri = (Array.isArray(r.opriri) ? r.opriri : []).map(obiect);
  const alte = opriri.filter((o) => !(o.lat === a.lat && o.lon === a.lon));
  const vizitate = (Array.isArray(r.vizitate) ? r.vizitate : []).map(obiect);
  return <ul className="mt-3 space-y-1 text-sm">
    <li>Status: {valoare(r.status)} · calitate {valoare(r.calitate)}</li>
    <li>Oprirea aleasă: {min1(a.durata_min)} min lângă {valoare(s.nume)} (la {min1(s.distanta_m)} m)</li>
    <li>{r.alegere == null ? "—" : a.element_id != null ? `stâlp existent confirmat: ${valoare(a.element_id)}` : "loc fără stâlp: stâlp nou prezis"}</li>
    <li>Alte opriri: {Array.isArray(r.opriri) ? alte.length : "—"}{alte.length ? ` (${alte.map((o) => `${min1(o.durata_min)} min`).join(", ")})` : ""}</li>
    <li>Ambiguitate: {r.ambiguitate == null ? "—" : r.ambiguitate ? "da" : "nu"}
      {r.ambiguitate === true && <span className="ml-1 font-semibold text-destructive">⚠ două opriri aproape egale, scor redus</span>}</li>
    <li>Stâlpi verificați în plus: {vizitate.length ? vizitate.map((v) => `${valoare(v.element_id)} (${min1(v.durata_min)} min)`).join(", ") : "—"}</li>
    <li>Motiv: {valoare(r.motiv)}</li>
  </ul>;
}
