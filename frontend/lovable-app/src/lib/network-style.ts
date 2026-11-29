import { bandaElement, type Legenda } from "@/lib/gis";
import type { Obiect } from "@/lib/rapoarte";

export type Colorare = "tip" | "scor";
export type Stare = "recent" | "static" | "predictie" | "conflict" | "retras" | "necunoscut";
export type Proprietati = Obiect;

export const TIPURI = [
  { clasa: "casa", label: "casă", color: "var(--kmz-casa)", radius: 4, shape: "circle" },
  { clasa: "important", label: "nod important", color: "var(--kmz-important)", radius: 6, shape: "circle" },
  { clasa: "origine", label: "origine JT", color: "var(--kmz-origine)", radius: 7, shape: "circle" },
  { clasa: "post", label: "post", color: "var(--kmz-post)", radius: 10, shape: "square" },
  { clasa: "aerian", label: "cablu aerian", color: "var(--kmz-aerian)", radius: 0, shape: "line" },
  { clasa: "ramura", label: "ramură", color: "var(--kmz-ramura)", radius: 0, shape: "line" },
  { clasa: "subteran", label: "subteran", color: "var(--kmz-subteran)", radius: 0, shape: "line" },
] as const;

export function tipElement(clasa: unknown, punct: boolean) {
  return TIPURI.find((tip) => tip.clasa === clasa && (tip.shape !== "line") === punct)
    ?? (punct ? TIPURI[1] : TIPURI[4]);
}

export function stareElement(p: Proprietati, _data?: string): Stare {
  if (p.predictie != null) return "predictie";
  if (p.nivel === "de_verificat") return "conflict";
  if (p.nivel === "scos_din_uz") return "retras";
  if (p.nivel !== "in_model") return "necunoscut";
  return p.verificat_recent === true || p.confirmat_de === "om" || p["verificat_om"] === true ? "recent" : "static";
}

export function stilElement(p: Proprietati, punct: boolean, _colorare: Colorare, data: string, legenda: Legenda | null = null) {
  const tip = tipElement(p.clasa, punct);
  const stare = stareElement(p, data);
  const color = p.nivel === "scos_din_uz" ? "var(--gis-retired)" : bandaElement(p, legenda).culoare;
  const halo = stare === "recent" ? "var(--status-recent)"
    : stare === "static" ? "var(--status-static)"
    : stare === "conflict" ? "var(--status-conflict)"
    : stare === "retras" ? "var(--status-retired)" : color;
  return {
    color, halo, shape: "circle" as "circle" | "square", radius: p.tip_element === "post_transformare" || tip.shape === "square" ? 5 : tip.radius, weight: p.nivel === "scos_din_uz" ? 1 : 2,
    haloVisible: stare !== "necunoscut",
    opacity: 0.9,
    fillOpacity: 0.9,
    dashArray: p.nivel === "scos_din_uz" || p.predictie != null ? "6 6" : undefined,
    haloDashArray: stare === "predictie" ? "6 6" : undefined,
  };
}

export const halouriVizibile = (zoom: number) => zoom >= 15;

export function zonaPrototip(raspuns: unknown): { centru: { lat: number; lon: number }; raza_m: number } | null {
  const zona = (raspuns && typeof raspuns === "object" ? (raspuns as Obiect)["zona"] : null) as unknown;
  if (!zona || typeof zona !== "object") return null;
  const { centru, raza_m } = zona as Obiect;
  if (!centru || typeof centru !== "object") return null;
  const { lat, lon } = centru;
  if (typeof lat !== "number" || !Number.isFinite(lat) || Math.abs(lat) > 90 || typeof lon !== "number" || !Number.isFinite(lon) || Math.abs(lon) > 180
    || typeof raza_m !== "number" || !Number.isFinite(raza_m) || raza_m <= 0) return null;
  return { centru: { lat, lon }, raza_m };
}
