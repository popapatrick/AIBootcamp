import { describe, expect, it } from "vitest";
import { analizaHarta, cautareStrada, geometriePredictii, indiciiStrada, lungimeFereastra, punctHarta, traseuHarta } from "@/lib/explicatii-harta";
import { axaTimp, culoareEfect, efectEveniment } from "@/lib/axa-timp";
import { citesteLegenda } from "@/lib/gis";
import { focusApi } from "@/lib/standardizare";
import { urlRetea } from "@/lib/scenarii";

describe("complete map steps only", () => {
  it("hides absent street steps and steps without a valid required point", () => {
    for (const v of [null, {}, { pasi: [{ pas: "cautare_strada", rezultat: { punct: null } }] }, { pasi: [{ pas: "cautare_strada", punct: { lat: 44, lon: null } }] }]) expect(cautareStrada(v)).toBeNull();
    expect(cautareStrada({ pasi: [{ pas: "cautare_strada", rezultat: { punct: [44, 26] } }] })?.["punct"]).toEqual([44, 26]);
  });
  it("hides analysis without chosen route and never invents a straight route", () => {
    for (const v of [{}, { pasi: [{ pas: "analiza_harta", ales: null }] }, { pasi: [{ pas: "analiza_harta", ales: { traseu: null } }] }, { pasi: [{ pas: "analiza_harta", ales: { traseu: [[44, 26]] } }] }]) expect(analizaHarta(v)).toBeNull();
    expect(analizaHarta({ pasi: [{ nume: "analiza_harta", rezultat: { ales: { traseu: [[44, 26], [44.1, 26.1]] } } }] })).not.toBeNull();
  });
  it("preserves supplied bends, converts prediction geometry and leaves band and score unchanged", () => {
    const points = [[44, 26], [44.02, 26], [44.02, 26.1]];
    const feature = { properties: { banda: "rosu", scor: 0.99, predictie: { traseu: points } }, geometry: { type: "LineString", coordinates: [[26, 44], [26.1, 44.02]] } };
    const result = geometriePredictii({ features: [feature] }).features[0];
    expect(result.geometry.coordinates).toEqual([[26, 44], [26, 44.02], [26.1, 44.02]]);
    expect(result.properties).toEqual(feature.properties); expect(feature.geometry.coordinates).toHaveLength(2);
  });
  it("accepts supplied GeoJSON routes and rejects invalid coordinates", () => {
    expect(traseuHarta({ type: "LineString", coordinates: [[26, 44], [27, 45]] })).toEqual([[44, 26], [45, 27]]);
    expect(punctHarta({ lat: 91, lon: 26 })).toBeNull(); expect(traseuHarta(null)).toEqual([]);
  });
  it("computes only window length from supplied bounds, preserving the API clue", () => {
    expect(lungimeFereastra({ de_la_m: 10.2, pana_la_m: 75.8 })).toBe(66);
    expect(lungimeFereastra({ de_la_m: null, pana_la_m: 10 })).toBeNull();
    expect(indiciiStrada({ indiciu: { text: "  lângă nr. 15  " } })).toBe("  lângă nr. 15  ");
  });
});
describe("horizontal timeline rules", () => {
  it("starts exactly August 1 2026 and spaces dates proportionally through today", () => {
    const axis = axaTimp([{ data: "2026-08-01" }, { data: "2026-08-11" }, { data: "2026-08-21" }], "2026-11-15");
    expect(axis.positions[0]).toBe(36);
    expect((axis.positions[1] ?? 0) - (axis.positions[0] ?? 0)).toBe((axis.positions[2] ?? 0) - (axis.positions[1] ?? 0));
    expect(axis.months).toHaveLength(4);
    expect(axis.endX).toBeGreaterThan(axis.positions[2] ?? 0);
  });
  it("keeps same-day targets at least 36px apart without crossing the next day", () => {
    const axis = axaTimp([{ data: "2026-11-14" }, { data: "2026-11-14" }, { data: "2026-11-14" }, { data: "2026-11-15" }], "2026-11-15");
    expect(axis.positions).toEqual([11376, 11412, 11448, 11484]);
  });
  it.each([
    [{ schimbari: [{ scor_inainte: null, scor_dupa: 0.66 }] }, "adaugat"],
    [{ eticheta: "demontat" }, "scos"],
    [{ eticheta: "mutare_fire" }, "mutat"],
    [{ schimbari: [{ scor_inainte: 0.4, scor_dupa: 0.6 }] }, "scor_sus"],
    [{ schimbari: [{ scor_inainte: 0.6, scor_dupa: 0.4 }] }, "scor_jos"],
    [{ eticheta: "verificare_om" }, "verificat_om"],
  ])("classifies effect without score thresholds %j", (event, effect) => expect(efectEveniment(event)).toBe(effect));
  it("resolves timeline colors from API legend even when score contradicts the band", () => {
    const legend = citesteLegenda({ benzi: [{ banda: "rosu", culoare: "#ff0000", text: "API" }] });
    expect(culoareEfect({ scor: 0.99, decizie: { banda: "rosu" } }, legend)).toBe("#ff0000");
  });
  it("retains focus zoom with bbox and uses the required dated read query", () => {
    expect(focusApi({ bbox: [26, 44, 27, 45], zoom: 17 })).toEqual({ bbox: [26, 44, 27, 45], zoom: 17 });
    expect(urlRetea("https://api.test", "2026-11-15")).toBe("https://api.test/retea?data=2026-11-15");
  });
});
