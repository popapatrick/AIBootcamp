import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useTracking } from "@/hooks/use-tracking";
import L from "leaflet";
import { deseneazaTracking } from "@/components/tracking-map";
import { focusApi } from "@/lib/standardizare";
import { badgeDecizie } from "@/lib/scenarii";

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });
const tour = { tura_id: "API-TOUR", duree: null, durata_min: 5, puncte: [{ t: "2026-11-15T08:00:00", lat: 44.28, lon: 26.06 }, { t: "2026-11-15T08:05:00", lat: 44.282, lon: 26.062 }] };
it("selecting and playing a tour never applies it; skipping permits one exact request", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response('{"tracking":[]}'));
  vi.stubGlobal("fetch", fetcher); const refreshed = vi.fn().mockResolvedValue(undefined);
  const { result } = renderHook(() => useTracking("https://api.example", "2026-11-15", refreshed));
  act(() => result.current.select(tour));
  await act(async () => { await result.current.aplica(); });
  expect(fetcher).not.toHaveBeenCalled(); expect(result.current.completed).toBe(false);
  act(() => result.current.sfarsit());
  await act(async () => { await result.current.aplica(); });
  expect(fetcher.mock.calls[0]).toEqual(["https://api.example/tracking/aplica", expect.objectContaining({ method: "POST", body: '{"tura_id":"API-TOUR"}' })]); expect(refreshed).toHaveBeenCalledTimes(1);
});
it("pause stops x60 playback and restart returns to zero", () => {
  vi.useFakeTimers(); const { result } = renderHook(() => useTracking("https://api.example", "2026-11-15", async () => {}));
  act(() => result.current.select(tour)); act(() => result.current.porneste());
  act(() => vi.advanceTimersByTime(1000)); expect(result.current.secunde).toBeCloseTo(60);
  act(() => result.current.pauza()); act(() => vi.advanceTimersByTime(1000)); expect(result.current.secunde).toBeCloseTo(60);
  act(() => result.current.dinNou()); expect(result.current.secunde).toBe(0); expect(result.current.running).toBe(false);
});
it("reduced motion holds until the supplied next arrival before jumping", () => {
  vi.useFakeTimers(); vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  const { result } = renderHook(() => useTracking("https://api.example", "2026-11-15", async () => {}));
  act(() => result.current.select({ ...tour, tracking: [{ t_ajungere: 0 }, { t_ajungere: 120 }] })); act(() => result.current.porneste());
  act(() => vi.advanceTimersByTime(1000)); expect(result.current.secunde).toBe(0);
  act(() => vi.advanceTimersByTime(1000)); expect(result.current.secunde).toBe(120);
});
it("drawing reveals stops only at arrival and fetches the presumed link from network IDs", () => {
  const old = L.Browser.svg; Object.defineProperty(L.Browser, "svg", { value: true, configurable: true });
  const el = document.createElement("div"); document.body.append(el); const map = L.map(el).setView([44.28, 26.06], 16);
  const markers = vi.spyOn(L.Marker.prototype, "onAdd");
  const geojson = vi.spyOn(L, "geoJSON");
  const line = { type: "Feature", properties: { element_id: "LINK-API" }, geometry: { type: "LineString", coordinates: [[26.06, 44.28], [26.062, 44.282]] } };
  const r = { tracking: [{ tip: "scurta", eticheta: "Scurt din API", t_ajungere: 0, lat: 44.28, lon: 26.06 }, { tip: "stalp_presupus", eticheta: "Presupus din API", t_ajungere: 120, lat: 44.282, lon: 26.062, legatura_id: "LINK-API", scor_dupa: 0.45 }] };
  const drawing = deseneazaTracking(map, tour, r, { features: [line] }, null);
  drawing.update(119);
  const stops = () => markers.mock.contexts.filter((m): m is L.Marker => m instanceof L.Marker && m.options.pane === "tracking-stops");
  expect(stops()).toHaveLength(1); expect(stops()[0]?.getPopup()).toBeUndefined(); expect(geojson).not.toHaveBeenCalled();
  drawing.update(120); expect(stops()).toHaveLength(2); expect(geojson).toHaveBeenCalledWith(line, expect.objectContaining({ pane: "tracking-stops" }));
  drawing.remove(); map.remove(); el.remove(); Object.defineProperty(L.Browser, "svg", { value: old, configurable: true });
});
it("supports the tracking API object bbox and its zoom", () => expect(focusApi({ bbox: { lat_min: 44.280158, lat_max: 44.285496, lon_min: 26.062294, lon_max: 26.069144 }, zoom: 16 })).toEqual({ bbox: [26.062294, 44.280158, 26.069144, 44.285496], zoom: 16 }));
it("shows human deletion in event badges", () => expect(badgeDecizie({ decizie: "sters" }).text).toBe("Șters de om"));
