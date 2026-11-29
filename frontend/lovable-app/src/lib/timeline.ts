import { obiect, type Obiect } from "@/lib/rapoarte";
import { toMs, type Eveniment, type Scenariu } from "@/lib/scenarii";

export const PAUZA_EVENIMENT_MS = 150;
export function programeazaEveniment(previous: ReturnType<typeof setTimeout> | null, read: () => void) {
  if (previous) clearTimeout(previous);
  return setTimeout(read, PAUZA_EVENIMENT_MS);
}

export function dataEveniment(e: Obiect | null): string | null {
  const d = typeof e?.data === "string" ? e.data.slice(0, 10) : "";
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(toMs(d)) && new Date(toMs(d)).toISOString().slice(0, 10) === d ? d : null;
}

/** Retains entries with missing dates without inventing a snapshot date. */
export function intrariEvenimente(value: unknown): Eveniment[] {
  if (!Array.isArray(value)) return [];
  return value.filter((e) => e && typeof e === "object" && !Array.isArray(e))
    .map((e) => ({ ...e, data: typeof e.data === "string" ? e.data : "" }))
    .sort((a, b) => (dataEveniment(a) ?? "9999-99-99").localeCompare(dataEveniment(b) ?? "9999-99-99"));
}

export function indiceEveniment(events: Eveniment[], selectie: "prima" | "ultima" | "pastreaza", anterior: Obiect | null, eventId?: unknown) {
  if (!events.length) return -1;
  if (eventId != null) {
    const index = events.findIndex((e) => e.event_id === eventId);
    if (index >= 0) return index;
  }
  if (selectie === "pastreaza") {
    const index = events.findIndex((e) => anterior?.event_id != null && e.event_id === anterior.event_id && e.data === anterior.data);
    if (index >= 0) return index;
  }
  return selectie === "prima" ? 0 : events.length - 1;
}

export function etichetaEveniment(e: Obiect): string {
  if (typeof e["eticheta_text"] === "string") return e["eticheta_text"];
  if ([e.eticheta, e.tip].some((v) => v === "tracking_gps" || v === "oprire_tracking")) return "—";
  const labels: Record<string, string> = { mutare_fire: "mutare fire", racordare: "racordare", decizie_om: "decizie om", demontat: "demontat", val_apeluri: "val de apeluri" };
  return labels[String(e.eticheta)] ?? (typeof e.eticheta === "string" && e.eticheta ? e.eticheta : typeof e.tip === "string" && e.tip ? e.tip : "—");
}

export function schimbariEveniment(e: Obiect): Obiect[] {
  return Array.isArray(e.schimbari) ? e.schimbari.filter((r: unknown) => r && typeof r === "object" && !Array.isArray(r)).map(obiect) : [];
}

/** Operational events have no report extraction fields; supplied metrics remain optional. */
export const evenimentOperatiune = (e: Obiect) => e.tip === "tracking_tura" || e.tip === "stergere_om";
export function metriciOperatiune(e: Obiect) {
  return { durata: e["durata_min"] ?? null, opriri: e["nr_opriri"] ?? e["numar_opriri"] ?? e["n_opriri"] ?? (typeof e["opriri"] === "number" ? e["opriri"] : null) };
}

/** Each cache belongs to one API base and can be invalidated after writes. */
let versiuneDemo = 0;
export function invalideazaCacheDemo() { versiuneDemo++; }
export class CacheInstantanee {
  private snapshots = new Map<string, Obiect>();
  private versiune = versiuneDemo;
  get(scene: Scenariu, date: string) {
    if (this.versiune !== versiuneDemo) { this.snapshots.clear(); this.versiune = versiuneDemo; }
    return this.snapshots.get(`${scene}|${date}`);
  }
  set(scene: Scenariu, date: string, snapshot: Obiect) {
    if (this.versiune !== versiuneDemo) { this.snapshots.clear(); this.versiune = versiuneDemo; }
    this.snapshots.set(`${scene}|${date}`, snapshot);
  }
  clear(scene?: Scenariu) {
    if (!scene) this.snapshots.clear();
    else for (const key of this.snapshots.keys()) if (key.startsWith(`${scene}|`)) this.snapshots.delete(key);
  }
}
