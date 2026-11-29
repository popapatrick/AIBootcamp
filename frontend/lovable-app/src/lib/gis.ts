import { numar, obiect, valoare, type Obiect } from "@/lib/rapoarte";
import { textApi } from "@/lib/standardizare";

export type Banda = { banda: string; culoare: string | null; text: string; de_la: unknown };
export type Legenda = { benzi: Banda[]; linii: Obiect[]; insigne: Obiect[] };
export type Straturi = { gis: boolean; rapoarte: boolean; predictii: boolean; verificat: boolean; zona: boolean };
export const STRATURI_INITIALE: Straturi = { gis: true, rapoarte: true, predictii: true, verificat: true, zona: true };
export type Fundal = "osm" | "gri";

// API colors are data, not hard-coded palette choices. Reject non-color CSS values.
export function culoareApi(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const color = value.trim();
  return /^(#[\da-f]{3,8}|(?:rgb|rgba|hsl|hsla|oklch)\([\d\s.,%/+-]+\)|[a-z]+)$/i.test(color) ? color : null;
}
export function citesteLegenda(value: unknown): Legenda {
  const r = obiect(value);
  const rows = (v: unknown) => Array.isArray(v) ? v.filter((x) => x && typeof x === "object" && !Array.isArray(x)).map(obiect) : [];
  return {
    benzi: rows(r["benzi"]).map((b) => ({ banda: String(b["banda"] ?? b["cod"] ?? b["cheie"] ?? ""), culoare: culoareApi(b["culoare"]), text: textApi(b.text), de_la: b["de_la"] })),
    linii: rows(r["linii"]), insigne: rows(r["insigne"]),
  };
}
export function bandaElement(p: Obiect, legenda: Legenda | null) {
  const banda = p["banda"] == null ? undefined : legenda?.benzi.find((b) => b.banda === String(p["banda"]));
  return { text: banda?.text ?? "—", culoare: banda?.culoare ?? "var(--gis-neutral)" };
}
export function elementVizibil(p: Obiect, s: Straturi) {
  const apartenente = [
    [p["eticheta_origine"] === "GIS", s.gis],
    [p["eticheta_origine"] === "Din raport", s.rapoarte],
    [p.predictie != null, s.predictii],
    [p["banda"] === "portocaliu" || p["banda"] === "rosu", s.verificat],
  ];
  // Unclassified API elements stay visible; missing metadata must not hide the network.
  return !apartenente.some(([apartine]) => apartine) || apartenente.some(([apartine, activ]) => apartine && activ);
}
export function reteaVizibila(geo: unknown, s: Straturi) {
  const r = obiect(geo);
  return { ...r, type: "FeatureCollection" as const, features: Array.isArray(r.features) ? r.features.filter((f) => elementVizibil(obiect(f?.properties), s)) : [] };
}
export function cautaElement(geo: unknown, text: string): Obiect | null {
  const query = text.trim().toLocaleLowerCase("ro");
  if (!query) return null;
  const features = obiect(geo).features;
  if (!Array.isArray(features)) return null;
  const matches = (f: Obiect, exact: boolean) => {
    const p = obiect(f.properties);
    const values = [p.element_id, p.strada, p["nume_strada"], p["denumire_strada"], p["street"], p["street_name"]];
    return values.some((v) => typeof v === "string" || typeof v === "number" ? exact ? String(v).toLocaleLowerCase("ro") === query : String(v).toLocaleLowerCase("ro").includes(query) : false);
  };
  return features.find((f) => matches(obiect(f), true)) ?? features.find((f) => matches(obiect(f), false)) ?? null;
}
export const tipLizibil = (value: unknown) => ({ nod: "Nod", tronson: "Tronson", post_transformare: "Post de transformare" } as Record<string, string>)[String(value)] ?? valoare(value);
export const sursaGis = (value: unknown) => ({ coordonate: "Coordonate", clic: "Clic pe hartă", geocodare: "Din adresă", trace: "Din traseu", operator: "Operator", gis: "GIS" } as Record<string, string>)[String(value)] ?? valoare(value);
export function dataLizibila(value: unknown) {
  if (typeof value !== "string") return "—";
  const d = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !Number.isFinite(Date.parse(d)) || new Date(d).toISOString().slice(0, 10) !== d) return "—";
  return `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
}
export const proportieScor = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
export function motiveElement(value: unknown): Obiect[] {
  return Array.isArray(value) ? value.map((m) => typeof m === "string" ? { text: m } : obiect(m)).sort((a, b) => String(b.data ?? "").localeCompare(String(a.data ?? ""))) : [];
}
export async function marcheazaVerificat(base: string, id: string, signal?: AbortSignal): Promise<{ ok: boolean; detail: string | null }> {
  try {
    const r = await fetch(`${base}/element/${encodeURIComponent(id)}/verificare`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", ...(signal ? { signal } : {}) });
    if (r.ok) return { ok: true, detail: null };
    const result = obiect(await r.json().catch(() => ({})));
    return { ok: false, detail: result.detail == null ? null : valoare(result.detail) };
  } catch { return { ok: false, detail: null }; }
}
export const scorLizibil = numar;
