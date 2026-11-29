export type Obiect = {
  [key: string]: any;
  id?: any; element_id?: any; tip_element?: any; clasa?: any; nivel?: any; scor?: any;
  ultima_verificare?: any; confirmat_de?: any; predictie?: any; motiv?: any; motive?: any;
  text?: any; elemente_atinse?: any; schimbari?: any; modificari?: any; pasi?: any;
  nume?: any; rezultat?: any; incredere?: any; ultima_actualizare?: any; event_id?: any;
  decizie?: any; status?: any; ce?: any; scor_inainte?: any; scor_dupa?: any; de_ce?: any;
  adresa?: any; alegere?: any; ambiguitate?: any; calitate?: any; centru?: any; data?: any; descriere?: any; detail?: any; distanta_m?: any; durata_min?: any; elemente?: any; features?: any; lat?: any; locatie?: any; lon?: any; motiv_mutare?: any; opriri?: any; properties?: any; puncte?: any; raza_m?: any; strada?: any; t?: any; trace?: any; trasee?: any; trunchiat?: any; vizitate?: any;
  verificat_recent?: any; tip?: any; eticheta?: any; rezumat?: any;
};
export const obiect = (v: unknown): Obiect => v && typeof v === "object" && !Array.isArray(v) ? v as Obiect : {};

export const numar = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v.toFixed(2).replace(".", ",") : "—";
export function valoare(v: unknown): string {
  if (v == null || v === "") return "—";
  if (typeof v === "number") return numar(v);
  if (typeof v === "boolean") return v ? "da" : "nu";
  if (Array.isArray(v)) return v.length ? v.map(valoare).join(" · ") : "—";
  if (typeof v === "object") return Object.entries(v).map(([k, x]) => `${k.replaceAll("_", " ")}: ${valoare(x)}`).join(" · ") || "—";
  const text = String(v);
  if (text === "sters") return "Șters de om";
  if (text === "tracking_gps" || text === "oprire_tracking") return "—";
  const etichete: Record<string, string> = { in_model: "În rețea", predictie: "Predicție", de_verificat: "De verificat", scos_din_uz: "Demontat probabil", retea_start: "GIS", generat_model: "Din raport", ai_cli: "AI (live)", ai_api: "AI (live)", ai_cache: "AI (cache)", regex: "Regex (simplificat)", traseu_pe_strazi: "Traseu pe străzi", traseu_strada_osm: "Traseu pe străzi OSM", adaugat: "Adăugat", actualizat: "Actualizat", aplicat: "Aplicat", neaplicat: "Neaplicat", respins: "Respins", extractie: "Extracție", geocodare: "Geocodare", potrivire: "Potrivire", scor: "Scor", trace: "Trace", decizie_om: "Decizie om", mutare_fire: "Mutare fire" };
  return etichete[text] ?? text.replaceAll("_", " ");
}

export function texteExemple(raspuns: unknown): string[] {
  if (!Array.isArray(raspuns)) return [];
  return [...new Set(raspuns.map((exemplu) => {
    const e = obiect(exemplu);
    return typeof e.text === "string" ? e.text : Object.values(e).find((v) => typeof v === "string");
  }).filter((v): v is string => typeof v === "string" && v.trim().length > 0))];
}

export function exempluDiferit(texte: string[], anterior: string | undefined, random = Math.random): string | null {
  const alternative = texte.filter((text) => text !== anterior);
  const optiuni = alternative.length ? alternative : texte;
  if (!optiuni.length) return null;
  const index = Math.min(optiuni.length - 1, Math.floor(random() * optiuni.length));
  return optiuni[index] ?? null;
}

export function elementeAtinse(raspuns: unknown): string[] {
  const r = obiect(raspuns);
  const ids = new Set<string>();
  for (const list of [r.elemente_atinse, r.schimbari, r.modificari]) {
    if (!Array.isArray(list)) continue;
    for (const el of list) {
      const id = typeof el === "string" || typeof el === "number" ? el : obiect(el).element_id ?? obiect(el).id;
      if (id != null && String(id)) ids.add(String(id));
    }
  }
  return [...ids];
}

export const CAMPURI_TRACE = ["zgomot_m", "durata_oprire_min", "acoperire", "decalaj_m"] as const;
export type CampTrace = typeof CAMPURI_TRACE[number];
export type TraceParams = Partial<Record<CampTrace, number>> & { dezactivat?: true };

export function parametriTrace(campuri: Partial<Record<CampTrace, string>>, dezactivat: boolean): TraceParams | undefined {
  const params: TraceParams = {};
  for (const cheie of CAMPURI_TRACE) {
    const brut = campuri[cheie]?.trim();
    if (!brut) continue;
    const n = Number(brut);
    if (!Number.isFinite(n) || (cheie === "acoperire" && (n < 0 || n > 1))) continue;
    params[cheie] = n;
  }
  if (dezactivat) params.dezactivat = true;
  return Object.keys(params).length ? params : undefined;
}

export function corpRaport(text: string, sursa: string, data: string, _traceParams?: TraceParams) {
  return { text, sursa, ...(data ? { data } : {}) };
}

export function numePas(pas: Obiect): string {
  const nume = pas["pas"] ?? pas.nume;
  return typeof nume === "string" ? nume : "";
}

export function campuriPas(pas: Obiect): Obiect {
  const rezultat = obiect(pas.rezultat);
  return { ...pas, ...obiect(pas["detalii"]), ...rezultat, ...obiect(rezultat["detalii"]) };
}

const METODE_GEOCODARE: Record<string, string> = {
  osm_cache: "cache OSM", gasit: "cache OSM", ai_estimare: "estimare AI din străzi cunoscute",
  trace: "din traseu", necunoscut: "necunoscut", in_afara_zonei: "în afara zonei",
};
export function geocodareLizibila(v: unknown): string {
  return typeof v === "string" ? METODE_GEOCODARE[v] ?? valoare(v) : valoare(v);
}
export function faraPozitie(pas: Obiect): boolean {
  const r = campuriPas(pas);
  return [r["metoda"], r.status].some((v) => v === "necunoscut" || v === "in_afara_zonei");
}
export function procent(v: unknown): string {
  return typeof v === "number" && Number.isFinite(v) ? `${Number((v * 100).toFixed(2)).toString().replace(".", ",")}%` : "—";
}

export function pasiOrdonati(raspuns: unknown): Obiect[] {
  const r = obiect(raspuns);
  const pasi = Array.isArray(r.pasi) ? r.pasi.filter((p) => p && typeof p === "object" && !Array.isArray(p)).map((p) => ({ ...p, nume: numePas(p) })) : [];
  const ordine = ["extractie", "geocodare", "trace", "potrivire", "predictie", "scor"];
  return [...pasi].sort((a, b) => {
    const index = (n: unknown) => { const i = ordine.indexOf(String(n)); return i < 0 ? ordine.length : i; };
    return index(a.nume) - index(b.nume);
  });
}
