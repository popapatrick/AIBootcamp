import { describe, expect, it } from "vitest";
import { corpActiune, detecteazaOpriri, isoPlus, mesajFireMutate, mesajRacordare, textFireMutate, textRacordare, textTraseu, zonaDinRezultat } from "@/lib/actiuni";

const loc = { lat: 44.2817381, lon: 26.0649962 };
describe("map action rules", () => {
  it("builds bodies with only allowed fields", () => {
    expect(corpActiune("t", "racordari", "2026-10-01", { locatie: loc })).toEqual({ text: "t", sursa: "racordari", data: "2026-10-01", locatie: loc });
    expect(corpActiune("t", "mentenanta", "")).toEqual({ text: "t", sursa: "mentenanta" });
    const trace = [{ t: "2026-10-01T08:00:00", lat: 1, lon: 2 }];
    expect(corpActiune("t", "mentenanta", "2026-10-01", { trace })).toEqual({ text: "t", sursa: "mentenanta", data: "2026-10-01", trace });
  });
  it("prefills texts with 6-decimal coordinates", () => {
    expect(textRacordare(loc, "")).toBe("Cerere racordare: client nou, casă la coord 44.281738, 26.064996");
    expect(textRacordare(loc, "Str. Florilor 3")).toBe("Cerere racordare: client nou, casă la coord 44.281738, 26.064996, Str. Florilor 3");
    expect(textFireMutate("sens giratoriu", loc)).toBe("Fire mutate: sens giratoriu, centru 44.281738, 26.064996. S-au mutat firele aeriene.");
    expect(textTraseu("Str. Lungă")).toBe("Raport tabletă: stâlp nou necartat pe Str. Lungă, lucrare executată. Am verificat și stâlpii din jur.");
  });
  it("adds new trace points 25 s after the last one", () => {
    expect(isoPlus("2026-10-01T08:59:50", 25)).toBe("2026-10-01T09:00:15");
  });
  it("detects stops of at least 3 minutes within 12 m and stars the longest", () => {
    const p = (t: string, lat: number) => ({ t: `2026-10-01T${t}`, lat, lon: 26 });
    const o = detecteazaOpriri([p("08:00:00", 44), p("08:02:00", 44.00005), p("08:04:00", 44.00006), p("08:05:00", 44.01), p("08:07:00", 44.01)]);
    expect(o).toHaveLength(1);
    expect(o[0]!.durata_min).toBe(4);
    expect(o[0]!.stea).toBe(true);
  });
  it("reads zone/result messages without crashing on missing fields", () => {
    expect(zonaDinRezultat({ pasi: [{ nume: "potrivire", rezultat: { status: "zona", elemente: 5, trunchiat: true } }] }, loc))
      .toEqual({ centru: loc, raza_m: null, eticheta: "Zonă de verificat (5 elemente) (limitat)" });
    expect(mesajFireMutate({ pasi: [{ nume: "potrivire", rezultat: { status: "absent_din_model" } }] }, null)).toBe("Niciun element în zonă, nimic de marcat");
    expect(mesajFireMutate({ event_id: "E1" }, { features: [] })).toBe("Nu s-a putut propune un traseu nou, elementele sunt doar marcate");
    expect(mesajRacordare({ decizie: "neaplicat", pasi: [{ nume: "scor", rezultat: { motive: ["sub prag"] } }] }, null)).toBe("Cererea nu a fost aplicată (scor prea mic): sub prag");
    expect(mesajRacordare({ event_id: "E1" }, { features: [{ properties: { element_id: "NOU-E1-casa", nivel: "in_model", scor: 0.9 } }] })).toBe("Racord aplicat în model (scor 0,90)");
  });
});
