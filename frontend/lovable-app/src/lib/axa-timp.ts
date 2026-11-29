import { bandaElement, culoareApi, type Legenda } from "@/lib/gis";
import { obiect, type Obiect } from "@/lib/rapoarte";
import { bandaIntrare, listaObiecte } from "@/lib/explicatii-harta";
import { dataEveniment, schimbariEveniment } from "@/lib/timeline";
import { DAY, toMs } from "@/lib/scenarii";

export const START_AXA = "2026-08-01";
export type Efect = "adaugat" | "scos" | "mutat" | "scor_sus" | "scor_jos" | "verificat_om" | "neutru";
export function efectEveniment(e: Obiect): Efect {
  const label = String(e.eticheta ?? "").toLocaleLowerCase("ro").replaceAll("_", " ");
  const decision = String(obiect(e.decizie).text ?? e.decizie ?? "").toLocaleLowerCase("ro");
  const changes = schimbariEveniment(e);
  const actions = changes.map((c) => String(c.ce ?? "").toLowerCase());
  if (/decizie om|verificare om|verificat de om/.test(label) || changes.some((c) => c["verificat_om"] === true)) return "verificat_om";
  if (/demont|scos|retras/.test(`${label} ${decision} ${actions.join(" ")}`)) return "scos";
  if (/mutare|mutat/.test(`${label} ${decision} ${actions.join(" ")}`)) return "mutat";
  if (/ad[aă]ugat/.test(label) || changes.some((c) => c.scor_inainte == null) || actions.includes("adaugat") || decision === "adaugat") return "adaugat";
  if (changes.some((c) => typeof c.scor_inainte === "number" && typeof c.scor_dupa === "number" && c.scor_dupa > c.scor_inainte)) return "scor_sus";
  if (changes.some((c) => typeof c.scor_inainte === "number" && typeof c.scor_dupa === "number" && c.scor_dupa < c.scor_inainte)) return "scor_jos";
  return "neutru";
}
export function culoareEfect(e: Obiect, legenda: Legenda | null): string {
  const effect = efectEveniment(e);
  const badge = legenda?.insigne.find((i) => i["cod"] === effect);
  return culoareApi(badge?.["culoare"]) ?? bandaElement({ banda: badge?.["banda"] ?? bandaIntrare(e) }, legenda).culoare;
}
/** Expand the day scale uniformly so every same-day target remains at least 36px apart. */
export function axaTimp(events: Obiect[], today: string) {
  const counts = new Map<string, number>();
  events.forEach((e) => { const d = dataEveniment(e) ?? today; counts.set(d, (counts.get(d) ?? 0) + 1); });
  const dayWidth = Math.max(14, ...[...counts.values()].map((n) => n * 36));
  const start = toMs(START_AXA), end = Math.max(start, toMs(today));
  const days = Math.max(1, (end - start) / DAY);
  const seen = new Map<string, number>();
  const positions = events.map((e) => {
    const d = dataEveniment(e) ?? today, index = seen.get(d) ?? 0;
    seen.set(d, index + 1);
    return 36 + Math.max(0, Math.min(days, (toMs(d) - start) / DAY)) * dayWidth + index * 36;
  });
  const months: { label: string; x: number }[] = [];
  for (let t = new Date(`${START_AXA}T00:00:00Z`); t.getTime() <= end; t.setUTCMonth(t.getUTCMonth() + 1)) {
    months.push({ label: t.toLocaleDateString("ro-RO", { month: "short", timeZone: "UTC" }), x: 36 + (t.getTime() - start) / DAY * dayWidth });
  }
  return { positions, months, width: 72 + (days + 1) * dayWidth, endX: 36 + days * dayWidth };
}
