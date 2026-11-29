// Ajutoare browser-safe pentru acțiunile pe hartă (C5 racordare, C6 fire mutate, C7 traseu).
import { obiect, valoare, type Obiect } from "@/lib/rapoarte";

export type Loc = { lat: number; lon: number };
export type LocOperator = Loc & { precizie_m: number | null; zona: string | null };
export type IndiciuOperator = { tip: unknown; valoare: unknown; gasit: boolean | null };
export type RaspunsOperator = { ok: true; locatie: LocOperator; indicii: IndiciuOperator[] }
  | { ok: false; mesaj: string; indicii: IndiciuOperator[]; cereClic: boolean };
export type PunctTraseu = { t: string; lat: number; lon: number };
export type Traseu = { id: string; descriere: string; adresa: string; data: string; puncte: PunctTraseu[] };
export type Oprire = Loc & { durata_min: number; inceput?: string; sfarsit?: string; n_puncte?: number; stea?: boolean };
export type OverlaySpec = {
  clic?: Loc | null | undefined;
  operator?: LocOperator | null | undefined;
  zona?: { centru: Loc; raza_m: number | null; eticheta: string } | null | undefined;
  traseu?: { puncte: PunctTraseu[]; selectat: number | null; editabil: boolean } | null | undefined;
  opriri?: Oprire[] | undefined;
  alegere?: Loc | null | undefined;
  pulse?: string[] | undefined;
  fitKey?: number | undefined;
};
export type OverlayHandlers = { onPunct?: (i: number) => void; onMutaPunct?: (i: number, loc: Loc) => void };

const finit = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const coord = (n: number) => n.toFixed(6);
export const min1 = (v: unknown) => finit(v) ? String(Math.round(v * 10) / 10).replace(".", ",") : "—";
export const locValid = (v: unknown): Loc | null => { const o = obiect(v); return finit(o.lat) && finit(o.lon) ? { lat: o.lat, lon: o.lon } : null; };

export function corpActiune(text: string, sursa: string, data?: string | null, extra: { locatie?: Loc | null; locatie_operator?: LocOperator | null; trace?: PunctTraseu[] } = {}) {
  const corp: Record<string, unknown> = { text, sursa };
  const e = extra as { locatie?: Loc | null | undefined; trace?: PunctTraseu[] | undefined };
  if (data && /^\d{4}-\d{2}-\d{2}$/.test(data)) corp["data"] = data;
  if (e.locatie) corp["locatie"] = { lat: e.locatie.lat, lon: e.locatie.lon };
  else if (extra.locatie_operator) {
    const l = extra.locatie_operator;
    corp["locatie_operator"] = { lat: l.lat, lon: l.lon, simulata: true,
      ...(l.precizie_m == null ? {} : { precizie_m: l.precizie_m }), ...(l.zona == null ? {} : { zona: l.zona }) };
  }
  if (e.trace?.length) corp["trace"] = e.trace.map((p) => ({ t: p.t, lat: p.lat, lon: p.lon }));
  return corp;
}

export const textRacordare = (l: Loc, adresa: string) =>
  `Cerere racordare: client nou, casă la coord ${coord(l.lat)}, ${coord(l.lon)}${adresa.trim() ? `, ${adresa.trim()}` : ""}`;
export const textRacordareOperator = (descriere: string) => `Cerere racordare: client nou, casă pe ${descriere.trim()}`;
export const textFireMutate = (motiv: string, l: Loc) =>
  `Fire mutate: ${motiv}, centru ${coord(l.lat)}, ${coord(l.lon)}. S-au mutat firele aeriene.`;
export const textTraseu = (adresa: string) => `Raport tabletă: stâlp nou necartat pe ${adresa}, lucrare executată. Am verificat și stâlpii din jur.`;

export function indiciiOperator(raw: unknown): IndiciuOperator[] {
  return Array.isArray(raw) ? raw.map((v) => {
    const o = obiect(v);
    return { tip: o.tip, valoare: o["valoare"], gasit: typeof o["gasit"] === "boolean" ? o["gasit"] : null };
  }) : [];
}

export async function locatieOperatorDemo(base: string, descriere: string, signal?: AbortSignal): Promise<RaspunsOperator> {
  const indisponibil: RaspunsOperator = { ok: false, mesaj: "API indisponibil, setează API_BASE", indicii: [], cereClic: false };
  if (!base) return indisponibil;
  try {
    const response = await fetch(`${base}/locatie-operator-demo?text=${encodeURIComponent(descriere.trim())}`, { signal: signal ?? null });
    const raw = obiect(await response.json().catch(() => null));
    if (response.status === 422) {
      const detail = obiect(raw.detail);
      return { ok: false, mesaj: typeof detail["mesaj"] === "string" ? detail["mesaj"] : "—", indicii: indiciiOperator(detail["indicii"]), cereClic: true };
    }
    if (!response.ok) return indisponibil;
    const loc = locValid(raw);
    if (!loc) return indisponibil;
    return { ok: true, locatie: { ...loc,
      precizie_m: finit(raw["precizie_m"]) && raw["precizie_m"] >= 0 ? raw["precizie_m"] : null,
      zona: typeof raw["zona"] === "string" && raw["zona"] ? raw["zona"] : null }, indicii: indiciiOperator(raw["indicii"]) };
  } catch { return indisponibil; }
}

const ms = (t: string) => Date.parse(/Z|[+-]\d\d:?\d\d$/.test(t) ? t : `${t}Z`);
export const isoPlus = (t: string, sec: number) => new Date(ms(t) + sec * 1000).toISOString().slice(0, 19);

export function distM(a: Loc, b: Loc) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Previzualizare: puncte consecutive la ≤12 m pe ≥3 minute = o oprire; cea mai lungă primește steluță. */
export function detecteazaOpriri(p: PunctTraseu[], maxM = 12, minSec = 180): Oprire[] {
  const out: Oprire[] = [];
  let i = 0;
  while (i < p.length) {
    let j = i;
    while (j + 1 < p.length && distM(p[j]!, p[j + 1]!) <= maxM) j++;
    const dur = (ms(p[j]!.t) - ms(p[i]!.t)) / 1000;
    if (j > i && dur >= minSec) {
      const seg = p.slice(i, j + 1);
      out.push({ lat: seg.reduce((s, x) => s + x.lat, 0) / seg.length, lon: seg.reduce((s, x) => s + x.lon, 0) / seg.length,
        durata_min: dur / 60, inceput: p[i]!.t, sfarsit: p[j]!.t, n_puncte: seg.length });
    }
    i = j + 1;
  }
  const max = out.reduce((m, o) => Math.max(m, o.durata_min), 0);
  const k = out.findIndex((o) => o.durata_min === max);
  if (k >= 0) out[k]!.stea = true;
  return out;
}

export function normalizeazaPuncte(raw: unknown): PunctTraseu[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(obiect).filter((p) => typeof p.t === "string" && finit(p.lat) && finit(p.lon))
    .map((p) => ({ t: String(p.t).slice(0, 19), lat: p.lat, lon: p.lon }));
}
export function listaTrasee(raw: unknown): Traseu[] {
  const arr = Array.isArray(raw) ? raw : Array.isArray(obiect(raw).trasee) ? obiect(raw).trasee : [];
  return arr.map(obiect).filter((t: Obiect) => t.id != null).map((t: Obiect) => ({
    id: String(t.id), descriere: typeof t.descriere === "string" ? t.descriere : String(t.id),
    adresa: typeof t.adresa === "string" ? t.adresa : "", data: typeof t.data === "string" ? t.data.slice(0, 10) : "",
    puncte: normalizeazaPuncte(t.puncte),
  }));
}

export const rezultatPas = (rez: unknown, nume: string): Obiect | null => {
  const pasi = obiect(rez).pasi;
  const p = Array.isArray(pasi) ? pasi.find((x) => obiect(x).nume === nume) : null;
  return p ? obiect(obiect(p).rezultat) : null;
};
export function motivDinPasi(rez: unknown): string {
  const pasi = Array.isArray(obiect(rez).pasi) ? obiect(rez).pasi.map(obiect) : [];
  for (const nume of ["scor", "potrivire", "predictie", "extractie"]) {
    const p = pasi.find((x: Obiect) => x.nume === nume);
    if (!p) continue;
    const r = obiect(p.rezultat);
    const motive = Array.isArray(r.motive) && r.motive.length ? r.motive : Array.isArray(p.motive) ? p.motive : null;
    if (motive?.length) return motive.map((m: any) => typeof m === "string" ? m : valoare(m?.text ?? m)).join(" · ");
    if (r.motiv) return valoare(r.motiv);
  }
  return "—";
}

const featuresNoi = (snap: unknown, prefix: string) =>
  (Array.isArray(obiect(snap).features) ? obiect(snap).features : []).map((f: unknown) => obiect(obiect(f).properties))
    .filter((p: Obiect) => typeof p.element_id === "string" && p.element_id.startsWith(prefix));

export function mesajRacordare(rez: unknown, snap: unknown): string | null {
  const r = obiect(rez);
  if (r.decizie === "neaplicat") return `Cererea nu a fost aplicată (scor prea mic): ${motivDinPasi(rez)}`;
  const noi = featuresNoi(snap, `NOU-${r.event_id}-`);
  const aplicate = noi.filter((p: Obiect) => p.nivel === "in_model");
  if (aplicate.length) {
    const casa = aplicate.find((p: Obiect) => String(p.element_id).endsWith("-casa")) ?? aplicate[0];
    return `Racord aplicat în model (scor ${valoare(casa.scor)})`;
  }
  return noi.length ? `Racord propus ca predicție: ${noi.length} elemente noi, punctate pe hartă` : null;
}
export function mesajFireMutate(rez: unknown, snap: unknown): string | null {
  const z = rezultatPas(rez, "potrivire");
  if (z?.status === "absent_din_model") return "Niciun element în zonă, nimic de marcat";
  return featuresNoi(snap, `MUT-${obiect(rez).event_id}-`).length ? null : "Nu s-a putut propune un traseu nou, elementele sunt doar marcate";
}
export function zonaDinRezultat(rez: unknown, clic: Loc | null): OverlaySpec["zona"] {
  const z = rezultatPas(rez, "potrivire");
  if (!z || z.status !== "zona") return null;
  const centru = locValid(z.centru) ?? clic;
  if (!centru) return null;
  return { centru, raza_m: finit(z.raza_m) ? z.raza_m : null,
    eticheta: `Zonă de verificat (${finit(z.elemente) ? z.elemente : "—"} elemente)${z.trunchiat === true ? " (limitat)" : ""}` };
}
export function overlayTrace(rez: unknown): Pick<OverlaySpec, "opriri" | "alegere" | "pulse"> {
  const t = rezultatPas(rez, "trace");
  if (!t) return {};
  const opriri = (Array.isArray(t.opriri) ? t.opriri : []).map((o: unknown) => {
    const l = locValid(o); const d = obiect(o).durata_min;
    return l ? { ...l, durata_min: finit(d) ? d : 0 } : null;
  }).filter(Boolean) as Oprire[];
  const pulse = (Array.isArray(t.vizitate) ? t.vizitate : []).map((v: unknown) => obiect(v).element_id).filter((id: unknown) => id != null).map(String);
  return { opriri, alegere: locValid(t.alegere), pulse };
}

export type RaspunsTrimitere = { ok: true; rezultat: Obiect } | { ok: false; mesaj: string; detaliu?: string | undefined };
export async function trimiteRaport(base: string, corp: Record<string, unknown>): Promise<RaspunsTrimitere> {
  if (!base) return { ok: false, mesaj: "API indisponibil, setează API_BASE" };
  let r: Response;
  try {
    r = await fetch(`${base}/rapoarte`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corp) });
  } catch { return { ok: false, mesaj: "API indisponibil, setează API_BASE" }; }
  const json = await r.json().catch(() => null);
  if (!r.ok) {
    const d = obiect(json).detail;
    return { ok: false, mesaj: "Raportul nu a putut fi procesat", detaliu: d == null ? `HTTP ${r.status}` : typeof d === "string" ? d : JSON.stringify(d) };
  }
  return { ok: true, rezultat: obiect(json) };
}
