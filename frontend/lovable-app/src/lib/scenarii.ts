import { elementeAtinse, obiect, type Obiect } from "@/lib/rapoarte";

export type Scenariu = "normal" | "extrem";
export type Eveniment = Obiect & { data: string };
export const DAY = 86400000;
export const azi = () => new Date().toISOString().slice(0, 10);
export const toMs = (d: string) => Date.parse(`${d.slice(0, 10)}T00:00:00Z`);
export const toD = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function urlRetea(base: string, data: string, _scenariu: Scenariu = "normal") {
  return `${base}/retea?data=${encodeURIComponent(data)}`;
}
export const urlEvenimente = (base: string, _scenariu: Scenariu = "normal") => `${base}/evenimente`;
export function evenimenteValide(value: unknown): Eveniment[] {
  if (!Array.isArray(value)) return [];
  return value.filter((e): e is Eveniment => typeof e?.data === "string" && Number.isFinite(toMs(e.data)))
    .sort((a, b) => a.data.localeCompare(b.data));
}
export function zileEvenimente(events: Eveniment[]) {
  const first = events.at(0), last = events.at(-1);
  if (!first || !last) return [azi()];
  const days: string[] = [];
  for (let t = toMs(first.data); t <= toMs(last.data); t += DAY) days.push(toD(t));
  return days.length ? days : [azi()];
}

export const GRUPURI = [
  { key: "racordare", label: "Ramură pe etape" },
  { key: "demontat", label: "Segment demontat" },
  { key: "val_apeluri", label: "Val de apeluri (4 în 4 zile)" },
  { key: "mutare_fire", label: "mutare_fire" },
  { key: "decizie_om", label: "decizie_om" },
] as const;
export function grupEveniment(e: Eveniment): string | null {
  // eticheta is required for scenario bands; never infer them from informative IDs.
  if (typeof e.eticheta !== "string" || !e.eticheta) return null;
  if (e.eticheta === "racordare" || typeof e.rezumat === "string" && e.rezumat.includes("7900101")) return "racordare";
  return GRUPURI.some((g) => g.key === e.eticheta) ? e.eticheta : null;
}
export function badgeDecizie(e: Obiect): { text: string; className: string } {
  if (e.decizie === "sters") return { text: "Șters de om", className: "change-badge change-retras" };
  if (e.decizie === "tracking_gps" || e.decizie === "oprire_tracking") return { text: "—", className: "" };
  const human = e.eticheta === "decizie_om" || e.tip === "decizie_om";
  if (e.decizie === "aplicat") return { text: human ? "acceptat de om" : "aplicat", className: "change-badge change-aplicat" };
  if (e.decizie === "respins") return { text: "predicție respinsă", className: "change-badge change-respins" };
  if (["adaugat", "predictie", "de_verificat", "neaplicat"].includes(e.decizie)) return { text: e.decizie === "predictie" ? "predicție" : e.decizie === "de_verificat" ? "de verificat" : e.decizie, className: `change-badge event-decision-${e.decizie}` };
  return { text: typeof e.decizie === "string" ? e.decizie : "—", className: "" };
}
export const scrierePermisa = (scenariu: Scenariu) => scenariu === "normal";

// Deadline-based playback catches up by skipping obsolete dates when the API is slow.
// A new snapshot is requested only after the previous one finishes.
export function pasPlay(start: number, total: number, elapsed: number, duration = 40000) {
  if (total <= 1) return 0;
  const remaining = Math.max(0, total - 1 - start);
  return Math.min(total - 1, start + Math.floor(Math.max(0, elapsed) / duration * remaining));
}
export function pozitiiMarcaje(events: Eveniment[], first: string, last: string) {
  const span = Math.max(1, toMs(last) - toMs(first));
  const gap = Math.min(8, 100 / Math.max(1, events.length - 1));
  const positions = events.map((e) => (toMs(e.data) - toMs(first)) / span * 100);
  for (let i = 1; i < positions.length; i++) positions[i] = Math.max(positions[i] ?? 0, (positions[i - 1] ?? 0) + gap);
  if ((positions.at(-1) ?? 0) > 100) {
    positions[positions.length - 1] = 100;
    for (let i = positions.length - 2; i >= 0; i--) positions[i] = Math.min(positions[i] ?? 0, (positions[i + 1] ?? 0) - gap);
  }
  return positions;
}
export function centruApeluri(geo: unknown, events: Eveniment[], data: string): [number, number] | null {
  const ids = new Set(events.filter((e) => e.eticheta === "val_apeluri" && e.data.slice(0, 10) <= data).flatMap(elementeAtinse));
  const points: number[][] = [];
  const walk = (v: unknown) => {
    if (!Array.isArray(v)) return;
    if (typeof v[0] === "number" && typeof v[1] === "number") { points.push([v[0], v[1]]); return; }
    v.forEach(walk);
  };
  const features = obiect(geo)["features"];
  if (!Array.isArray(features)) return null;
  for (const f of features) if (ids.has(String(f?.properties?.element_id ?? f?.properties?.id))) walk(f?.geometry?.coordinates);
  if (!points.length) return null;
  return [points.reduce((sum, p) => sum + (p[1] ?? 0), 0) / points.length, points.reduce((sum, p) => sum + (p[0] ?? 0), 0) / points.length];
}
