import { campuriPas, numePas, obiect, type Obiect } from "@/lib/rapoarte";
import { textApi } from "@/lib/standardizare";

export type PunctHarta = [number, number];
export function punctHarta(v: unknown): PunctHarta | null {
  const p = obiect(v);
  const lat = Array.isArray(v) ? v[0] : p.lat;
  const lon = Array.isArray(v) ? v[1] : p.lon ?? p["lng"];
  return typeof lat === "number" && Number.isFinite(lat) && Math.abs(lat) <= 90 && typeof lon === "number" && Number.isFinite(lon) && Math.abs(lon) <= 180 ? [lat, lon] : null;
}
export const listaObiecte = (v: unknown): Obiect[] => Array.isArray(v) ? v.filter((x) => x && typeof x === "object" && !Array.isArray(x)).map(obiect) : [];
export const finit = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export function traseuHarta(v: unknown): PunctHarta[] {
  const p = obiect(v);
  if (p["type"] === "LineString" && Array.isArray(p["coordinates"])) return p["coordinates"].map((c: unknown) => Array.isArray(c) ? punctHarta([c[1], c[0]]) : null).filter((c: PunctHarta | null): c is PunctHarta => c != null);
  const points = Array.isArray(v) ? v : p.puncte ?? p["linie"] ?? p["coordinates"];
  return Array.isArray(points) ? points.map(punctHarta).filter((c): c is PunctHarta => c != null) : [];
}
export function pasHarta(value: unknown, name: string): Obiect | null {
  const step = listaObiecte(obiect(value).pasi).find((p) => numePas(p) === name);
  return step ? campuriPas(step) : null;
}
export function cautareStrada(value: unknown): Obiect | null {
  const step = pasHarta(value, "cautare_strada");
  return step && punctHarta(step["punct"]) ? step : null;
}
export function analizaHarta(value: unknown): Obiect | null {
  const step = pasHarta(value, "analiza_harta");
  return step && traseuHarta(obiect(step["ales"])["traseu"]).length >= 2 ? step : null;
}
export const idCandidat = (v: unknown) => typeof v === "string" || typeof v === "number" ? String(v) : textApi(obiect(v).element_id ?? obiect(v).id);
export function pozitieElement(v: unknown, geo: unknown): PunctHarta | null {
  const p = obiect(v);
  const direct = punctHarta(p["punct"] ?? p["pozitie"] ?? p.locatie ?? p);
  if (direct) return direct;
  const feature = listaObiecte(obiect(geo).features).find((f) => String(f.properties?.element_id ?? f.properties?.id) === idCandidat(v));
  const geometry = obiect(feature?.["geometry"]);
  return geometry["type"] === "Point" && Array.isArray(geometry["coordinates"]) ? punctHarta([geometry["coordinates"][1], geometry["coordinates"][0]]) : null;
}
export function indiciiStrada(s: Obiect): string | null {
  const i = obiect(s["indiciu"]);
  if (typeof i.text === "string") return i.text;
  if (i.tip == null || i["numar"] == null) return null;
  const tip = ({ langa: "lângă nr.", numar: "nr.", intre: "între", dupa: "după nr.", inainte: "înainte de nr." } as Record<string, string>)[String(i.tip)] ?? textApi(i.tip);
  return `${tip} ${textApi(i["numar"])}${s.strada != null ? ` pe ${textApi(s.strada)}` : ""}`;
}
export const lungimeFereastra = (s: Obiect) => finit(s["pana_la_m"]) && finit(s["de_la_m"]) ? Math.round(s["pana_la_m"] - s["de_la_m"]) : null;
export const metodaFereastra = (v: unknown) => ({ ancore: "ancore din rapoarte anterioare", conventie: "convenție de numerotare, fără ancore", indiciu: "indiciu din text" } as Record<string, string>)[String(v)] ?? textApi(v);
export function bandaIntrare(value: unknown): unknown {
  const r = obiect(value), change = listaObiecte(r.schimbari)[0];
  return obiect(obiect(r["standardizare"]).decizie)["banda"] ?? obiect(r.decizie)["banda"] ?? change?.["banda_dupa"] ?? change?.["banda"] ?? r["banda"];
}
/** Only supplied route geometry changes rendering; scores never select a band. */
export function geometriePredictii(geo: unknown): Obiect {
  const r = obiect(geo);
  return { ...r, features: listaObiecte(r.features).map((f) => {
    const points = traseuHarta(obiect(f.properties?.predictie)["traseu"]);
    return points.length >= 2 ? { ...f, geometry: { type: "LineString", coordinates: points.map(([lat, lon]) => [lon, lat]) } } : f;
  }) };
}
