import { numar, obiect, valoare, type Obiect } from "@/lib/rapoarte";

export type SemnExtractie = { text: string; clasa: string; tooltip?: string };

export function semnExtractie(cod: unknown): SemnExtractie | null {
  if (cod === "ai_cache") return { text: "AI (cache)", clasa: "semn-ai-cache" };
  if (cod === "ai_api" || cod === "ai_cli") return { text: "AI (live)", clasa: "semn-ai-api", tooltip: "Text nou standardizat acum de AI (Claude Haiku)" };
  if (cod === "regex") return { text: "Regex (simplificat)", clasa: "semn-regex", tooltip: "Regex = extracție simplă, fără AI, ultima rezervă" };
  return null;
}

const METODE: Record<string, string> = {
  traseu_strada_osm: "traseu pe străzi OSM",
  lant_racordare: "lanț de racordare",
  zona_mutata: "fire mutate",
  pozitie_din_trace: "poziție din traseul GPS",
  propunere_proprietate: "propunere din raport",
};
export function metodaLizibila(metoda: unknown): string {
  if (metoda == null || metoda === "") return "—";
  const brut = String(metoda);
  return METODE[brut] ?? valoare(brut);
}

export function dinRaport(p: Obiect): boolean {
  return p["din_raport"] === true || p["sursa"] === "raport" || p.confirmat_de === "raport";
}

export function etichetaElement(p: Obiect): string | null {
  if (p.confirmat_de === "om") return "Confirmat de om";
  if (p.nivel === "predictie") return `Predicție · ${metodaLizibila(obiect(p.predictie)["metoda"])} · scor ${numar(p.scor)}`;
  if (p.nivel === "in_model" && dinRaport(p)) return "Din raport";
  return null;
}

export const NOTA_PREDICTIE = "Poziția prezisă vine din scor și străzile OSM; AI face doar standardizarea textului. Nu e aplicată în model până la confirmare.";
export const NOTA_TREAPTA = "Treapta = cât de departe s-a căutat racordarea; peste 1 = rază extinsă, încredere mai mică";

export function origineLizibila(origine: unknown): string {
  if (origine == null || origine === "") return "—";
  return ({ retea_start: "GIS", generat_model: "Din raport" } as Record<string, string>)[String(origine)] ?? valoare(origine);
}

export function predictieSlaba(predictie: unknown): { treapta: number | null } | null {
  const p = obiect(predictie);
  if (p["slaba"] !== true) return null;
  const n = p["treapta"];
  return { treapta: typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 4 ? n : null };
}

export function sursaLocatieLizibila(sursa: unknown): string {
  if (sursa == null || sursa === "") return "—";
  const etichete: Record<string, string> = { text: "din text", clic: "din clic pe hartă", operator_simulat: "poziția SIMULATĂ a operatorului" };
  return etichete[String(sursa)] ?? String(sursa);
}
