export const API_KEY = "API_BASE";
export const API_SESIUNE_KEY = "API_BASE_SESIUNE";
const curata = (v: string | null | undefined) => (v ?? "").trim().replace(/\/+$/, "");

export function basenameDinBase(baseUrl: string | undefined): string {
  const b = (baseUrl || "/").replace(/\/+$/, "");
  return b === "" ? "/" : b.startsWith("/") ? b : `/${b}`;
}

export type IntrareApi = { search: string; hostname: string; origin: string; baseUrl: string; salvat: string | null; sesiune?: string | null };
// Ordine: ?api= -> suprascriere manuală din sesiune -> bază diferită de "/" (origin) -> localhost:8000 -> valoarea salvată.
export function alegeApiBase({ search, hostname, origin, baseUrl, salvat, sesiune }: IntrareApi): string {
  const brut = new URLSearchParams(search).get("api");
  if (brut != null) {
    const c = curata(brut);
    if (/^https?:\/\//i.test(c)) return c;
  }
  if (sesiune && curata(sesiune)) return curata(sesiune);
  if ((baseUrl || "/") !== "/") return curata(origin);
  if (hostname === "localhost" || hostname === "127.0.0.1") return "http://localhost:8000";
  return curata(salvat);
}

export function getApiBase(): string {
  if (typeof window === "undefined") return "";
  return alegeApiBase({ search: window.location.search, hostname: window.location.hostname, origin: window.location.origin, baseUrl: import.meta.env.BASE_URL, salvat: localStorage.getItem(API_KEY), sesiune: sessionStorage.getItem(API_SESIUNE_KEY) });
}

// ?api=<url> din bara de adrese -> API_BASE salvat, apoi parametrul e scos din URL.
export function aplicaApiDinUrl(pastreaza = false): string | null {
  if (typeof window === "undefined") return null;
  let url: URL;
  try {
    url = new URL(window.location.href);
  } catch {
    return null;
  }
  const brut = url.searchParams.get("api");
  if (brut == null) return null;
  if (!pastreaza) {
    url.searchParams.delete("api");
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }
  const curat = brut.trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(curat)) return null;
  localStorage.setItem(API_KEY, curat);
  return curat;
}
export type Nivel = "in_model" | "predictie" | "de_verificat" | "scos_din_uz";

type ElementProperties = { element_id?: string | number; id?: string | number; istoric?: any[]; [key: string]: any };
export function elementLaData(
  geo: { features?: { properties?: ElementProperties | null }[] } | null,
  id: string | null,
  detalii: ElementProperties | null,
): ElementProperties | null {
  if (id == null) return null;
  const properties = geo?.features?.find((feature) => String(feature.properties?.element_id ?? feature.properties?.id) === id || String(feature.properties?.id) === id)?.properties;
  if (!properties) return null;
  const acelasiElement = String(detalii?.element_id ?? detalii?.id) === id || properties.id != null && String(properties.id) === String(detalii?.id);
  return { ...properties, istoric: acelasiElement && Array.isArray(detalii?.istoric) ? detalii.istoric : [] };
}
