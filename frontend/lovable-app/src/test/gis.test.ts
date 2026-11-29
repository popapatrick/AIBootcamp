import { afterEach, describe, expect, it, vi } from "vitest";
import { bandaElement, cautaElement, citesteLegenda, dataLizibila, elementVizibil, marcheazaVerificat, motiveElement, proportieScor, STRATURI_INITIALE } from "@/lib/gis";

afterEach(() => vi.unstubAllGlobals());
describe("GIS display data rules", () => {
  it("starts every layer enabled", () => { expect(STRATURI_INITIALE).toEqual({ gis: true, rapoarte: true, predictii: true, verificat: true, zona: true }); });
  it("shows an overlapping feature while any matching layer is enabled", () => {
    const p = { eticheta_origine: "Din raport", predictie: {}, banda: "rosu" };
    const off = { gis: false, rapoarte: false, predictii: false, verificat: false, zona: true };
    expect(elementVizibil(p, off)).toBe(false);
    for (const key of ["rapoarte", "predictii", "verificat"] as const) expect(elementVizibil(p, { ...off, [key]: true })).toBe(true);
  });
  it("takes band text and color only from the legend and handles null", () => {
    const l = citesteLegenda({ benzi: [{ banda: "verde", culoare: "#012345", text: "Din API", de_la: 0.95 }] });
    expect(bandaElement({ banda: "verde", scor: 0 }, l)).toEqual({ text: "Din API", culoare: "#012345" });
    expect(bandaElement({ banda: null, scor: 1 }, l)).toEqual({ text: "—", culoare: "var(--gis-neutral)" });
    expect(citesteLegenda(null)).toEqual({ benzi: [], linii: [], insigne: [] });
  });
  it("searches loaded IDs and optional street names without matching null fields", () => {
    const features = [{ properties: { element_id: "N1", nume_strada: "Liviu Rebreanu" } }, { properties: { element_id: "N2", strada: null } }];
    expect(cautaElement({ features }, "n1")).toBe(features[0]);
    expect(cautaElement({ features }, "rebreanu")).toBe(features[0]);
    expect(cautaElement({ features }, "null")).toBeNull();
  });
  it("formats real dates and uses dash for missing/invalid dates", () => {
    expect(dataLizibila("2026-11-15")).toBe("15.11.2026");
    for (const value of [null, undefined, "2026-02-31"]) expect(dataLizibila(value)).toBe("—");
  });
  it("uses score only for clamped proportional bar length", () => {
    expect(proportieScor(0.37)).toBe(0.37);
    expect(proportieScor(null)).toBe(0);
    expect(proportieScor(2)).toBe(1);
  });
  it("sorts reasons most recent first without inventing missing effects", () => {
    expect(motiveElement([{ data: "2026-11-14", text: "A" }, { data: "2026-11-15", text: "B", efect: null }]).map((m) => m.text)).toEqual(["B", "A"]);
    expect(motiveElement(null)).toEqual([]);
  });
});
describe("human verification contract", () => {
  it("posts exactly an empty object to the encoded element endpoint", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true }); vi.stubGlobal("fetch", fetch);
    expect(await marcheazaVerificat("https://api.test", "N/1")).toEqual({ ok: true, detail: null });
    expect(fetch).toHaveBeenCalledWith("https://api.test/element/N%2F1/verificare", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  });
  it.each([400, 404, 422, 500, 501])("treats non-2xx %s as a failure with detail", async (status) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status, json: async () => ({ detail: "Motor indisponibil" }) }));
    expect(await marcheazaVerificat("https://api.test", "N1")).toEqual({ ok: false, detail: "Motor indisponibil" });
  });
});
