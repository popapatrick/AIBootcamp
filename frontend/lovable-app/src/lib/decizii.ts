import { scrierePermisa, type Scenariu } from "@/lib/scenarii";
import type { Obiect } from "@/lib/rapoarte";
export type Decizie = "accepta" | "respinge";
export function corpDecizie(decizie: Decizie, motiv: string, data?: string | null) {
  return { decizie, ...(motiv.trim() ? { motiv: motiv.trim() } : {}), ...(data ? { data } : {}) };
}
export function mesajEroareDecizie(status: number) {
  if (status === 409) return "Această predicție are deja o decizie (acceptată sau respinsă).";
  if (status === 404) return "Predicția nu mai există (necunoscută).";
  if (status === 400 || status === 422) return "Decizie invalidă: verifică valorile trimise.";
  if (status === 501) return "Decizia nu e disponibilă încă în motor.";
  return "API indisponibil, setează API_BASE";
}
export function poateDecide(el: Obiect | null, scenariu: Scenariu) {
  return scrierePermisa(scenariu) && el?.nivel === "predictie" && el.confirmat_de !== "om" && el.id != null;
}
