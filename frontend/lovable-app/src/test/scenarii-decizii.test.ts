import { describe, expect, it } from "vitest";
import { corpDecizie, mesajEroareDecizie, poateDecide } from "@/lib/decizii";
import { badgeDecizie, centruApeluri, evenimenteValide, grupEveniment, pasPlay, pozitiiMarcaje, scrierePermisa, urlEvenimente, urlRetea, zileEvenimente } from "@/lib/scenarii";

describe("human decision contract", () => {
  it("sends exactly decision and only completed optional fields", () => {
    expect(corpDecizie("accepta", "", null)).toEqual({ decizie: "accepta" });
    expect(corpDecizie("respinge", "  verificat  ", "2026-11-12")).toEqual({ decizie: "respinge", motiv: "verificat", data: "2026-11-12" });
  });
  it.each([
    [409, "Această predicție are deja o decizie (acceptată sau respinsă)."],
    [404, "Predicția nu mai există (necunoscută)."],
    [400, "Decizie invalidă: verifică valorile trimise."],
    [422, "Decizie invalidă: verifică valorile trimise."],
    [501, "Decizia nu e disponibilă încă în motor."],
    [500, "API indisponibil, setează API_BASE"],
  ])("maps decision error %i", (status, message) => expect(mesajEroareDecizie(Number(status))).toBe(message));
  it("allows only predictions with the motor id in normal scenario, never human-confirmed ones", () => {
    const el = { element_id: "node", id: "prediction-id", nivel: "predictie" };
    expect(poateDecide(el, "normal")).toBe(true);
    expect(poateDecide(el, "extrem")).toBe(false);
    expect(poateDecide({ ...el, confirmat_de: "om" }, "normal")).toBe(false);
    expect(poateDecide({ nivel: "predictie" }, "normal")).toBe(false);
  });
});
describe("scenario contract", () => {
  it("never sends the removed extreme parameter to network/events URLs", () => {
    expect(urlRetea("https://api.test", "2026-11-12", "extrem")).toBe("https://api.test/retea?data=2026-11-12");
    expect(urlEvenimente("https://api.test", "extrem")).toBe("https://api.test/evenimente");
    expect(urlEvenimente("https://api.test", "normal")).toBe("https://api.test/evenimente");
    expect(urlRetea("https://api.test", "2026-11-12", "normal")).toBe("https://api.test/retea?data=2026-11-12");
  });
  it("makes the extreme scenario read-only", () => {
    expect(scrierePermisa("normal")).toBe(true);
    expect(scrierePermisa("extrem")).toBe(false);
  });
  it("takes interval bounds from sorted event dates", () => {
    const events = evenimenteValide([{ data: "2026-11-12" }, {}, { data: "2026-11-10" }]);
    expect(zileEvenimente(events)).toEqual(["2026-11-10", "2026-11-11", "2026-11-12"]);
  });
  it("groups by label, not informative ID, and omits bands without labels", () => {
    expect(grupEveniment({ data: "2026-11-12", event_id: "EV-X01", eticheta: "demontat" })).toBe("demontat");
    expect(grupEveniment({ data: "2026-11-12", event_id: "EV-X01" })).toBeNull();
    expect(grupEveniment({ data: "2026-11-12", eticheta: "alt", rezumat: "nodul 7900101" })).toBe("racordare");
  });
  it("uses a 40-second full playback budget for any step count and catches up", () => {
    for (const total of [3, 74, 90, 1000]) {
      expect(pasPlay(0, total, 40000)).toBe(total - 1);
      expect(pasPlay(0, total, 20000)).toBe(Math.floor((total - 1) / 2));
    }
    expect(pasPlay(5, 10, 40000)).toBe(9);
    expect(pasPlay(0, 74, 38000, 38000)).toBe(73);
  });
  it("keeps adjacent call markers distinct and ordered on the timeline", () => {
    const events = [5, 6, 7, 8].map((day) => ({ data: `2026-11-0${day}` }));
    const positions = pozitiiMarcaje(events, "2026-09-01", "2026-11-12");
    expect(positions.at(-1)).toBeLessThanOrEqual(100);
    for (let i = 1; i < positions.length; i++) expect((positions[i] ?? 0) - (positions[i - 1] ?? 0)).toBeGreaterThanOrEqual(8);
  });
  it("derives the call-area center from touched geometry up to the selected date", () => {
    const geo = { features: [{ properties: { element_id: "A" }, geometry: { coordinates: [[26, 44], [28, 46]] } }] };
    const events = [{ data: "2026-11-12", eticheta: "val_apeluri", elemente_atinse: ["A"] }];
    expect(centruApeluri(geo, events, "2026-11-11")).toBeNull();
    expect(centruApeluri(geo, events, "2026-11-12")).toEqual([45, 27]);
  });
  it("distinguishes human-applied and rejected events while preserving unknown decisions", () => {
    expect(badgeDecizie({ decizie: "aplicat", eticheta: "decizie_om" }).text).toBe("acceptat de om");
    expect(badgeDecizie({ decizie: "aplicat" }).text).toBe("aplicat");
    expect(badgeDecizie({ decizie: "respins" }).text).toBe("predicție respinsă");
    expect(badgeDecizie({ decizie: "unknown" })).toEqual({ text: "unknown", className: "" });
  });
});
