import { afterEach, describe, expect, it, vi } from "vitest";
import { corpRaportEchipa, focusApi, gasesteEveniment, numeEchipa, progresRaport, sectiuniVizibile, textApi, urmatorulExemplu, valoareExtrasa } from "@/lib/standardizare";
import { CacheInstantanee } from "@/lib/timeline";
import { resetDemo } from "@/lib/demo";
import { aplicaApiDinUrl, getApiBase } from "@/lib/retea";
afterEach(() => vi.unstubAllGlobals());
describe("standardization API contract", () => {
  it("preserves API text exactly, including code-like text and whitespace", () => {
    expect(textApi("  decizie.text: in_model  ")).toBe("  decizie.text: in_model  ");
    expect(textApi("AI (live)")).toBe("AI (live)");
    expect(textApi(null)).toBe("—"); expect(textApi(undefined)).toBe("—");
  });
  it("formats extracted coordinates to five decimals and does not invent missing values", () => {
    expect(valoareExtrasa({ lat: 44.281738, lon: 26.064996 })).toBe("44.28174, 26.06500");
    expect(valoareExtrasa({ lat: null, lon: 26 })).toBe("—, 26.00000");
  });
  it("matches normalized original text before falling back to moment", () => {
    const events = [{ data: "2026-11-15", text_original: "other" }, { data: "2026-11-14", text_original: "  Raport\n nou " }];
    expect(gasesteEveniment({ data_moment: "2026-11-15", text: "Raport  nou" }, events)).toBe(1);
    expect(gasesteEveniment({ data_moment: "2026-11-15", text: "unknown" }, events)).toBe(0);
    expect(gasesteEveniment({ data_moment: "2026-11-13", text: "unknown" }, events)).toBe(-1);
  });
  it("cycles examples in list order", () => {
    expect(urmatorulExemplu(3, -1)).toBe(0); expect(urmatorulExemplu(3, 2)).toBe(0); expect(urmatorulExemplu(0, -1)).toBe(-1);
  });
  it.each(["mentenanta", "investitii", "racordari"] as const)("sends only text and team %s", (sursa) => {
    expect(corpRaportEchipa("Raport", sursa)).toEqual({ text: "Raport", sursa });
  });
  it("does not recognize other teams", () => { expect(numeEchipa("apel_client")).toBe("—"); });
  it("uses API bbox first and no focus for missing/invalid coordinates", () => {
    expect(focusApi({ bbox: [26, 44, 27, 45], lat: 44, lon: 26 })).toEqual({ bbox: [26, 44, 27, 45] });
    expect(focusApi({ lat: 44, lon: 26, zoom: 16 })).toEqual({ lat: 44, lon: 26, zoom: 16 });
    expect(focusApi(null)).toBeNull(); expect(focusApi({ lat: 190, lon: 26 })).toBeNull();
  });
  it("reveals four sections at 600ms intervals and instantly for reduced motion", () => {
    expect(sectiuniVizibile(599, false)).toBe(0); expect(sectiuniVizibile(600, false)).toBe(1);
    expect(sectiuniVizibile(2400, false)).toBe(4); expect(sectiuniVizibile(0, true)).toBe(4);
  });
  it("keeps new reports on standardization until response while cached reports advance each second", () => {
    expect(progresRaport(20000, false)).toBe(0);
    expect(progresRaport(999, true)).toBe(0); expect(progresRaport(1000, true)).toBe(1); expect(progresRaport(2000, true)).toBe(2);
  });
});
describe("demo reset and API navigation", () => {
  it("resets with POST and invalidates old cache snapshots", async () => {
    const cache = new CacheInstantanee(); cache.set("normal", "2026-11-15", { features: ["old"] });
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ evenimente: 70 }) }); vi.stubGlobal("fetch", fetch);
    expect(await resetDemo("https://api.test")).toEqual({ ok: true, evenimente: 70 });
    expect(fetch).toHaveBeenCalledWith("https://api.test/demo/reset", { method: "POST" });
    expect(cache.get("normal", "2026-11-15")).toBeUndefined();
    cache.set("normal", "2026-11-15", { features: ["new"] }); expect(cache.get("normal", "2026-11-15")).toEqual({ features: ["new"] });
  });
  it("does not clear cache on failed reset", async () => {
    const cache = new CacheInstantanee(); cache.set("normal", "2026-11-15", { features: ["old"] });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
    expect(await resetDemo("https://api.test")).toEqual({ ok: false });
    expect(cache.get("normal", "2026-11-15")).toEqual({ features: ["old"] });
  });
  it.each(["/", "/harta"])("preserves api on route %s while configuring API_BASE", (path) => {
    window.history.replaceState({}, "", `${path}?api=https://api.example.test/`);
    aplicaApiDinUrl(true);
    expect(window.location.search).toContain("api="); expect(getApiBase()).toBe("https://api.example.test");
  });
});
