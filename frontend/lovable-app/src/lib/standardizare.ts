import { obiect, numar, type Obiect } from "@/lib/rapoarte";

/** Display-ready API text must not pass through the legacy code translator. */
export function textApi(v: unknown): string {
  if (v == null) return "—";
  if (typeof v === "string") return v;
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "—";
  if (typeof v === "boolean") return v ? "da" : "nu";
  return "—";
}
export function valoareExtrasa(v: unknown): string {
  const p = obiect(v);
  if ("lat" in p || "lon" in p) {
    const coord = (n: unknown) => typeof n === "number" && Number.isFinite(n) ? n.toFixed(5) : "—";
    return `${coord(p.lat)}, ${coord(p.lon)}`;
  }
  if (Array.isArray(v)) return v.map(textApi).join(", ");
  return textApi(v);
}
export type Echipa = "mentenanta" | "investitii" | "racordari";
export const ECHIPE = [{ sursa: "mentenanta", text: "Mentenanță" }, { sursa: "investitii", text: "Investiții" }, { sursa: "racordari", text: "Racordări" }] as const;
export const numeEchipa = (v: unknown) => ECHIPE.find((e) => e.sursa === v)?.text ?? "—";
export function listaExemple(v: unknown): Obiect[] {
  return Array.isArray(v) ? v.filter((x) => x && typeof x === "object" && !Array.isArray(x)).map(obiect) : [];
}
export function exempleEchipa(v: unknown): Obiect[] {
  return listaExemple(v).filter((x) => typeof x.text === "string" && x.text.trim());
}
export function urmatorulExemplu(lungime: number, index: number) { return lungime ? (index + 1) % lungime : -1; }
export const corpRaportEchipa = (text: string, sursa: Echipa) => ({ text, sursa });
export const normalizeazaRaport = (v: unknown) => typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
export function gasesteEveniment(exemplu: Obiect, evenimente: Obiect[]): number {
  const text = normalizeazaRaport(exemplu.text);
  const index = text ? evenimente.findIndex((e) => normalizeazaRaport(e["text_original"]) === text) : -1;
  if (index >= 0) return index;
  const moment = textApi(exemplu["data_moment"]);
  return moment !== "—" ? evenimente.findIndex((e) => e.data === moment) : -1;
}
export type FocusApi = { bbox?: [number, number, number, number]; lat?: number; lon?: number; zoom?: number };
export function focusApi(v: unknown): FocusApi | null {
  const p = obiect(v), b = obiect(p["bbox"]);
  const bbox = Array.isArray(p["bbox"]) ? p["bbox"] : Object.keys(b).length ? [b["lon_min"], b["lat_min"], b["lon_max"], b["lat_max"]] : null;
  if (Array.isArray(bbox) && bbox.length === 4 && bbox.every((n) => typeof n === "number" && Number.isFinite(n)) && Math.abs(bbox[0]) <= 180 && Math.abs(bbox[2]) <= 180 && Math.abs(bbox[1]) <= 90 && Math.abs(bbox[3]) <= 90 && bbox[0] <= bbox[2] && bbox[1] <= bbox[3]) return { bbox: [bbox[0], bbox[1], bbox[2], bbox[3]], ...(typeof p["zoom"] === "number" && Number.isFinite(p["zoom"]) ? { zoom: p["zoom"] } : {}) };
  if (typeof p.lat !== "number" || !Number.isFinite(p.lat) || Math.abs(p.lat) > 90 || typeof p.lon !== "number" || !Number.isFinite(p.lon) || Math.abs(p.lon) > 180) return null;
  return { lat: p.lat, lon: p.lon, ...(typeof p["zoom"] === "number" && Number.isFinite(p["zoom"]) ? { zoom: p["zoom"] } : {}) };
}
export type ResultatHarta = { key: number; data: string; focus: FocusApi | null; ids: string[]; popups: { id: string; text: string; scor: unknown; banda: unknown; tip?: unknown }[] };
export const coordScor = numar;
export const sectiuniVizibile = (elapsed: number, reduce: boolean) => reduce ? 4 : Math.min(4, Math.max(0, Math.floor(elapsed / 600)));
export const progresRaport = (elapsed: number, cache: boolean) => cache ? Math.min(2, Math.floor(Math.max(0, elapsed) / 1000)) : 0;
