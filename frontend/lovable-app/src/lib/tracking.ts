import { numar, obiect, type Obiect } from "@/lib/rapoarte";
import { textApi, type Echipa } from "@/lib/standardizare";

export type PunctGps = { lat: number; lon: number; secunde: number };
export type TrackingHarta = { tura: Obiect; rezultat: Obiect | null; secunde: number; key: number };
export type RaspunsActiune = { ok: true; rezultat: Obiect } | { ok: false; mesaj: string; status: number };
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const coordTracking = (p: Obiect) => finite(p.lat) && Math.abs(p.lat) <= 90 && finite(p.lon) && Math.abs(p.lon) <= 180;
const rows = (v: unknown): Obiect[] => Array.isArray(v) ? v.filter((x) => x && typeof x === "object" && !Array.isArray(x)).map(obiect) : [];
export const tureApi = (v: unknown) => rows(Array.isArray(v) ? v : obiect(v)["ture"]);
export const turaAplicata = (tura: Obiect | null) => tura?.["aplicata"] === true;
export function opririTracking(r: unknown) {
  return rows(obiect(r)["tracking"]).sort((a, b) => (finite(a["t_ajungere"]) ? a["t_ajungere"] : Infinity) - (finite(b["t_ajungere"]) ? b["t_ajungere"] : Infinity));
}
export const opririVizibile = (r: unknown, secunde: number) => opririTracking(r).filter((s) => finite(s["t_ajungere"]) && secunde >= s["t_ajungere"]);
export function puncteGps(tura: Obiect): PunctGps[] {
  const points = rows(tura.puncte);
  const time = (t: unknown) => finite(t) ? t : typeof t === "string" ? Date.parse(t) / 1000 : NaN;
  const start = time(points[0]?.t);
  if (!Number.isFinite(start)) return [];
  return points.flatMap((p) => {
    const secunde = time(p.t) - start;
    return coordTracking(p) && Number.isFinite(secunde) && secunde >= 0 ? [{ lat: p.lat, lon: p.lon, secunde }] : [];
  }).sort((a, b) => a.secunde - b.secunde);
}
export function durataTracking(tura: Obiect, rezultat: Obiect | null) {
  return Math.max(0, puncteGps(tura).at(-1)?.secunde ?? 0, finite(tura.durata_min) ? tura.durata_min * 60 : 0,
    ...opririTracking(rezultat).map((s) => finite(s["t_ajungere"]) ? s["t_ajungere"] + (finite(s.durata_min) ? Math.max(0, s.durata_min) * 60 : 0) : 0));
}
export function pozitieTracking(tura: Obiect, rezultat: Obiect | null, secunde: number): { lat: number; lon: number } | null {
  const stop = opririVizibile(rezultat, secunde).find((s) => coordTracking(s) && finite(s.durata_min) && secunde < s["t_ajungere"] + s.durata_min * 60);
  if (stop) return { lat: stop.lat, lon: stop.lon };
  const points = puncteGps(tura), first = points[0];
  if (!first) return null;
  const index = points.findIndex((p) => p.secunde > secunde);
  if (index < 0) return points.at(-1) ?? null;
  if (index === 0) return first;
  const a = points[index - 1], b = points[index];
  if (!a || !b) return null;
  const ratio = b.secunde === a.secunde ? 1 : Math.max(0, Math.min(1, (secunde - a.secunde) / (b.secunde - a.secunde)));
  return { lat: a.lat + (b.lat - a.lat) * ratio, lon: a.lon + (b.lon - a.lon) * ratio };
}
export function avanseazaTracking(secunde: number, deltaMs: number, viteza: number, durata: number, reduce: boolean, rezultat: Obiect | null) {
  if (!reduce) return Math.min(durata, secunde + Math.max(0, deltaMs) / 1000 * viteza);
  // Reduced motion jumps between supplied stops, never moves across intermediate coordinates.
  const next = opririTracking(rezultat).find((s) => finite(s["t_ajungere"]) && s["t_ajungere"] > secunde);
  return Math.min(durata, next?.["t_ajungere"] ?? durata);
}
export function contoareTracking(r: unknown) {
  const stops = opririTracking(r);
  return { confirmati: stops.filter((s) => s.tip === "validare").length, presupusi: stops.filter((s) => s.tip === "stalp_presupus").length, scurte: stops.filter((s) => s.tip === "scurta").length };
}
export const corpGenerare = (echipa: Echipa, seed: string, data: string) => ({ echipa, ...(seed.trim() ? { seed: seed.trim() } : {}), data });
export const corpStergere = (motiv: string) => motiv.trim() ? { motiv: motiv.trim() } : {};
export const poateSterge = (p: Obiect | null) => p?.["stergibil"] === true;
export const minuteTracking = (v: unknown) => finite(v) ? `${new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 0 }).format(v)} min` : "—";
export const lungimeTracking = (v: unknown) => finite(v) ? `${new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 1 }).format(v / 1000)} km` : "—";
export const numarTracking = (v: unknown) => finite(v) ? new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 2 }).format(v) : "—";
export function ariaOprire(s: Obiect) {
  return `${textApi(s.eticheta)}${s.element_id == null ? "" : ` ${textApi(s.element_id)}`}${s.tip === "validare" ? `, scor ${numar(s.scor_inainte)} spre ${numar(s.scor_dupa)}` : s.tip === "stalp_presupus" ? `, scor ${numar(s.scor_dupa)}` : ""}`;
}
export async function actiuneApi(base: string, path: string, body: Obiect, signal?: AbortSignal): Promise<RaspunsActiune> {
  try {
    const r = await fetch(`${base}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), ...(signal ? { signal } : {}) });
    const result = obiect(await r.json().catch(() => ({})));
    if (r.ok) return { ok: true, rezultat: result };
    return { ok: false, status: r.status, mesaj: path.endsWith("/stergere") && r.status === 404 ? "Elementul nu mai există" : textApi(result.detail) };
  } catch { return { ok: false, status: 0, mesaj: "API indisponibil" }; }
}
export async function listeTure(base: string, signal?: AbortSignal): Promise<Obiect[]> {
  const r = await fetch(`${base}/tracking/ture`, signal ? { signal } : {});
  if (!r.ok) { const body = obiect(await r.json().catch(() => ({}))); throw new Error(textApi(body.detail)); }
  return tureApi(await r.json().catch(() => []));
}
