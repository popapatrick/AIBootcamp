import { afterEach, describe, expect, it, vi } from "vitest";
import { actiuneApi, ariaOprire, avanseazaTracking, contoareTracking, corpGenerare, corpStergere, durataTracking, opririVizibile, pozitieTracking, puncteGps, poateSterge } from "@/lib/tracking";
import { etichetaEveniment } from "@/lib/timeline";
import { valoare } from "@/lib/rapoarte";

afterEach(() => vi.unstubAllGlobals());
const tour = { durata_min: 70.9, puncte: [{ t: "2026-11-15T08:00:00", lat: 44.2804775, lon: 26.0670306 }, { t: "2026-11-15T08:00:15", lat: 44.2804933, lon: 26.0670208 }] };
const stops = { tracking: [{ tip: "validare", t_ajungere: 0, lat: 44.280467, lon: 26.066973, durata_min: 7.5, scor_inainte: 0.582, scor_dupa: 0.696, banda_inainte: "portocaliu", banda_dupa: "galben" }, { tip: "stalp_presupus", t_ajungere: 870, durata_min: 15 }, { tip: "scurta", t_ajungere: 1815 }, { tip: "validare", t_ajungere: 2595, scor_inainte: 0.269, scor_dupa: 0.391, banda_inainte: "rosu", banda_dupa: "rosu" }] };
describe("tracking contracts", () => {
  for (const echipa of ["mentenanta", "investitii", "racordari"] as const) it(`sends ${echipa}, optional seed and timeline date`, () => { expect(corpGenerare(echipa, "demo", "2026-11-15")).toEqual({ echipa, seed: "demo", data: "2026-11-15" }); });
  it("omits an empty seed", () => expect(corpGenerare("mentenanta", "  ", "2026-11-15")).toEqual({ echipa: "mentenanta", data: "2026-11-15" }));
  it("uses seconds relative to the first ISO timestamp", () => { expect(puncteGps(tour).map((p) => p.secunde)).toEqual([0, 15]); expect(puncteGps({ puncte: null })).toEqual([]); });
  it("accelerates one second by x60 without exceeding the end", () => { expect(avanseazaTracking(0, 1000, 60, 4254, false, stops)).toBe(60); expect(avanseazaTracking(4250, 1000, 120, 4254, false, stops)).toBe(4254); });
  it("reveals a stop exactly at arrival, never before", () => { expect(opririVizibile(stops, 869).length).toBe(1); expect(opririVizibile(stops, 870).length).toBe(2); });
  it("holds the tablet at the 7.5-minute stop", () => { expect(pozitieTracking(tour, stops, 449)).toEqual({ lat: 44.280467, lon: 26.066973 }); expect(pozitieTracking(tour, stops, 450)).toMatchObject({ lat: 44.2804933 }); });
  it("reduced motion jumps to the next API stop", () => expect(avanseazaTracking(0, 1000, 60, 4254, true, stops)).toBe(870));
  it("counts results by type, including unchanged bands", () => { expect(contoareTracking(stops)).toEqual({ confirmati: 2, presupusi: 1, scurte: 1 }); expect(durataTracking(tour, stops)).toBeCloseTo(4254); });
  it("includes increasing scores when both bands remain red", () => expect(ariaOprire({ eticheta: "Stâlp confirmat", element_id: "SIM-007", tip: "validare", scor_inainte: 0.269, scor_dupa: 0.391 })).toBe("Stâlp confirmat SIM-007, scor 0,27 spre 0,39"));
  it("uses the API timeline label and hides internal tracking codes", () => { expect(etichetaEveniment({ eticheta: "tracking_gps", eticheta_text: "Tracking echipă" })).toBe("Tracking echipă"); expect(etichetaEveniment({ eticheta: "oprire_tracking" })).toBe("—"); });
  for (const status of [404, 422, 501]) it(`preserves the API tracking detail for HTTP ${status}`, async () => { vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('{"detail":"motiv_exact din API"}', { status }))); expect(await actiuneApi("", "/tracking/genereaza", corpGenerare("mentenanta", "", "2026-11-15"))).toEqual({ ok: false, status, mesaj: "motiv_exact din API" }); });
  it("ignores missing GPS and arrival fields without inventing results", () => { expect(puncteGps({ puncte: [{ t: null, lat: null, lon: null }] })).toEqual([]); expect(opririVizibile({ tracking: [{ tip: "validare", t_ajungere: null }] }, 10000)).toEqual([]); });
});
describe("human deletion", () => {
  it("allows deletion only for strict dated stergibil=true", () => { expect(poateSterge({ stergibil: true })).toBe(true); for (const v of [false, null, undefined, "true", 1]) expect(poateSterge({ stergibil: v })).toBe(false); });
  it("omits an empty reason and sends only motiv otherwise", () => { expect(corpStergere(" ")).toEqual({}); expect(corpStergere("nu există în teren")).toEqual({ motiv: "nu există în teren" }); });
  it("posts deletion by element ID and reads the API count", async () => { const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ decizie: "sters", stergere: { n: 2 } }))); vi.stubGlobal("fetch", fetcher); const r = await actiuneApi("https://api.example", "/element/TRK-1/stergere", corpStergere("nu există în teren")); expect(fetcher).toHaveBeenCalledWith("https://api.example/element/TRK-1/stergere", expect.objectContaining({ method: "POST", body: '{"motiv":"nu există în teren"}' })); expect(r).toMatchObject({ ok: true, rezultat: { stergere: { n: 2 } } }); });
  it("shows the specific 404 message", async () => { vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('{"detail":"gone"}', { status: 404 }))); expect(await actiuneApi("", "/element/A/stergere", {})).toMatchObject({ ok: false, mesaj: "Elementul nu mai există" }); });
  it("preserves 409 detail verbatim", async () => { vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('{"detail":"deja_sters: e deja șters de om"}', { status: 409 }))); expect(await actiuneApi("", "/element/A/stergere", {})).toMatchObject({ ok: false, mesaj: "deja_sters: e deja șters de om" }); });
  it("displays the human deletion decision", () => expect(valoare("sters")).toBe("Șters de om"));
});
