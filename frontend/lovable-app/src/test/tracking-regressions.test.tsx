import { act, cleanup, render, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import L from "leaflet";
import ReteaMap from "@/components/ReteaMap";
import { useTracking } from "@/hooks/use-tracking";
import { turaAplicata } from "@/lib/tracking";
import { evenimentOperatiune, metriciOperatiune } from "@/lib/timeline";

const svg = L.Browser.svg;
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); Object.defineProperty(L.Browser, "svg", { value: svg, configurable: true }); });

it.each([{}, { aplicata: undefined }, { aplicata: null }, { aplicata: false }])("missing/null application flags are false: %j", (tour) => expect(turaAplicata(tour)).toBe(false));
it("only aplicata true means the tour is applied", () => expect(turaAplicata({ aplicata: true })).toBe(true));
it.each(["tracking_tura", "stergere_om"])("%s is operational rather than report extraction", (tip) => expect(evenimentOperatiune({ tip })).toBe(true));
it("ordinary report events retain their extraction flow", () => expect(evenimentOperatiune({ tip: "raport" })).toBe(false));
it("missing operational metrics are absent, not inferred from changes", () => expect(metriciOperatiune({ schimbari: [{}, {}], durata_min: null, nr_opriri: null })).toEqual({ durata: null, opriri: null }));
it("supplied zero and positive metrics are preserved", () => expect(metriciOperatiune({ durata_min: 71, nr_opriri: 0 })).toEqual({ durata: 71, opriri: 0 }));

const tour = { tura_id: "API-TURA", durata_min: 1, puncte: [{ t: 0, lat: 44.28, lon: 26.06 }, { t: 60, lat: 44.284, lon: 26.064 }] };
it("applying a generated tour once blocks subsequent writes, including replay", async () => {
  const fetcher = vi.fn(async (url: string) => new Response(JSON.stringify(url.endsWith("/genereaza") ? tour : url.endsWith("/ture") ? [{ ...tour, aplicata: true }] : { tracking: [] })));
  vi.stubGlobal("fetch", fetcher);
  const { result } = renderHook(() => useTracking("https://api.example", "2026-11-15", async () => {}));
  await act(async () => { await result.current.genereaza(); });
  expect(turaAplicata(result.current.tura)).toBe(false);
  act(() => result.current.sfarsit());
  await act(async () => { await result.current.aplica(); });
  expect(turaAplicata(result.current.tura)).toBe(true);
  expect(result.current.ture.every(turaAplicata)).toBe(true);
  await act(async () => { await result.current.aplica(); });
  act(() => { result.current.dinNou(); }); act(() => { result.current.sfarsit(); });
  await act(async () => { await result.current.aplica(); });
  expect(fetcher.mock.calls.filter(([u]) => u.endsWith("/tracking/aplica"))).toHaveLength(1);
});
it("selecting an already applied tour never posts even at the end", async () => {
  const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
  const { result } = renderHook(() => useTracking("https://api.example", "2026-11-15", async () => {}));
  act(() => result.current.select({ ...tour, aplicata: true })); act(() => result.current.sfarsit());
  await act(async () => { await result.current.aplica(); });
  expect(fetcher).not.toHaveBeenCalled();
});

function mapSetup() {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  Object.defineProperty(L.Browser, "svg", { value: true, configurable: true });
  const fit = vi.spyOn(L.Map.prototype, "fitBounds").mockImplementation(function (this: L.Map) { return this; });
  const stop = vi.spyOn(L.Map.prototype, "stop");
  const data = { type: "FeatureCollection", features: [{ type: "Feature", properties: { element_id: "API-NODE" }, geometry: { type: "Point", coordinates: [26.06, 44.28] } }, { type: "Feature", properties: { element_id: "API-NODE-2" }, geometry: { type: "Point", coordinates: [26.064, 44.284] } }] };
  return { fit, stop, props: { data, colorare: "scor" as const, selectedDate: "2026-11-15" } };
}
it("tracking entry stops pending flights and reuses visible network bounds without a zoom default", () => {
  const { fit, stop, props } = mapSetup();
  const view = render(<ReteaMap {...props} />); fit.mockClear(); stop.mockClear();
  view.rerender(<ReteaMap {...props} trackingActive />);
  expect(stop).toHaveBeenCalled(); expect(fit).toHaveBeenCalledTimes(1);
  const bounds = fit.mock.calls[0]?.[0]; if (!(bounds instanceof L.LatLngBounds)) throw new Error("Missing network bounds");
  expect(bounds.getSouthWest()).toEqual(L.latLng(44.28, 26.06)); expect(bounds.getNorthEast()).toEqual(L.latLng(44.284, 26.064));
  expect(fit.mock.calls[0]?.[1]).toEqual({ padding: [30, 30], animate: false });
});
it("selected tour bbox and zoom take priority over network and GPS bounds", () => {
  const { fit, props } = mapSetup();
  render(<ReteaMap {...props} trackingActive tracking={{ tura: { ...tour, focus: { bbox: [26.062, 44.281, 26.063, 44.282], zoom: 16 } }, rezultat: null, secunde: 0, key: 1 }} />);
  expect(fit.mock.calls.at(-1)).toEqual([[[44.281, 26.062], [44.282, 26.063]], { padding: [30, 30], maxZoom: 16, animate: false }]);
});
it("selected tour point uses its supplied zoom", () => {
  const { props } = mapSetup(); const setView = vi.spyOn(L.Map.prototype, "setView");
  render(<ReteaMap {...props} trackingActive tracking={{ tura: { ...tour, focus: { lat: 44.281, lon: 26.063, zoom: 17 } }, rezultat: null, secunde: 0, key: 1 }} />);
  expect(setView).toHaveBeenLastCalledWith([44.281, 26.063], 17, expect.objectContaining({ animate: false }));
});
it("tracking framing does not recenter subsequent user zooms", () => {
  vi.useFakeTimers();
  const { fit, props } = mapSetup();
  render(<ReteaMap {...props} trackingActive />);
  act(() => vi.advanceTimersByTime(600));
  const map = fit.mock.contexts[0]; if (!(map instanceof L.Map)) throw new Error("Missing map");
  fit.mockClear(); act(() => { map.fire("zoomend"); });
  expect(fit).not.toHaveBeenCalled(); cleanup(); vi.useRealTimers();
});
