import { obiect, type Obiect } from "@/lib/rapoarte";

export function searchIntro(search: Record<string, unknown>): { api?: string } {
  return typeof search["api"] === "string" ? { api: search["api"] } : {};
}
export function searchHarta(search: Record<string, unknown>): { api?: string; exemplu?: Obiect } {
  const exemplu = obiect(search["exemplu"]);
  return { ...searchIntro(search), ...(Object.keys(exemplu).length ? { exemplu } : {}) };
}
