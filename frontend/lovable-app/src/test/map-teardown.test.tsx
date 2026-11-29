import L from "leaflet";
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import ReteaMap from "@/components/ReteaMap";
import type { ResultatHarta } from "@/lib/standardizare";

const svg = L.Browser.svg;
const data = { type: "FeatureCollection", features: [
  { type: "Feature", properties: { element_id: "TEST-A" }, geometry: { type: "Point", coordinates: [26.06, 44.28] } },
  { type: "Feature", properties: { element_id: "TEST-B" }, geometry: { type: "Point", coordinates: [26.07, 44.29] } },
] };
const props = { data, colorare: "scor" as const, selectedDate: "2026-11-15" };
const result: ResultatHarta = { key: 1, data: props.selectedDate, focus: { bbox: [26.06, 44.28, 26.07, 44.29] }, ids: ["TEST-A"], popups: [{ id: "TEST-A", text: "Din API", scor: 0.6, banda: null }] };

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  Object.defineProperty(L.Browser, "svg", { value: true, configurable: true });
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: false } as MediaQueryList);
});
afterEach(() => {
  cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals();
  Object.defineProperty(L.Browser, "svg", { value: svg, configurable: true });
});

it("stops a focusIds flight before destruction and leaves no failing deferred work", () => {
  const fly = vi.spyOn(L.Map.prototype, "flyToBounds");
  const stop = vi.spyOn(L.Map.prototype, "stop");
  const remove = vi.spyOn(L.Map.prototype, "remove");
  const view = render(<ReteaMap {...props} focusIds={["TEST-A"]} focusKey={1} />);
  expect(fly).toHaveBeenCalledTimes(1);
  stop.mockClear();
  expect(() => view.unmount()).not.toThrow();
  expect(stop).toHaveBeenCalled();
  expect(stop.mock.invocationCallOrder[0]).toBeLessThan(remove.mock.invocationCallOrder[0] ?? 0);
  expect(() => vi.runAllTimers()).not.toThrow();
});

it("cancels result flight, popup delay and expiry on immediate teardown", () => {
  const fly = vi.spyOn(L.Map.prototype, "flyToBounds");
  const popup = vi.spyOn(L.Popup.prototype, "onAdd");
  const stop = vi.spyOn(L.Map.prototype, "stop");
  const view = render(<ReteaMap {...props} rezultatHarta={result} />);
  expect(fly).toHaveBeenCalledTimes(1); stop.mockClear();
  expect(() => view.unmount()).not.toThrow();
  expect(stop).toHaveBeenCalled();
  expect(() => vi.runAllTimers()).not.toThrow();
  expect(popup).not.toHaveBeenCalled();
});

it("stops an effect-owned focus flight when the network snapshot changes", () => {
  const stop = vi.spyOn(L.Map.prototype, "stop");
  const view = render(<ReteaMap {...props} focusIds={["TEST-A"]} focusKey={1} />);
  stop.mockClear();
  view.rerender(<ReteaMap {...props} data={{ ...data, features: [...data.features] }} focusIds={["TEST-A"]} focusKey={1} />);
  expect(stop).toHaveBeenCalled();
});

it("stops a cancelled result flight while the map remains mounted", () => {
  const stop = vi.spyOn(L.Map.prototype, "stop");
  const popup = vi.spyOn(L.Popup.prototype, "onAdd");
  const view = render(<ReteaMap {...props} rezultatHarta={result} />);
  stop.mockClear();
  view.rerender(<ReteaMap {...props} rezultatHarta={null} />);
  expect(stop).toHaveBeenCalled();
  expect(() => vi.runAllTimers()).not.toThrow();
  expect(popup).not.toHaveBeenCalled();
});

it("cancels analysis flight and delayed show without stopping a destroyed map", () => {
  const fly = vi.spyOn(L.Map.prototype, "flyToBounds");
  const view = render(<ReteaMap {...props} vizualizare={{ key: 1, data: props.selectedDate, focus: true, rezultat: { focus: { bbox: [26.06, 44.28, 26.07, 44.29] } } }} />);
  expect(fly).toHaveBeenCalledTimes(1);
  expect(() => view.unmount()).not.toThrow();
  expect(() => vi.runAllTimers()).not.toThrow();
});

it("cancels tracking framing scheduled for the next animation frame", () => {
  const fit = vi.spyOn(L.Map.prototype, "fitBounds");
  const view = render(<ReteaMap {...props} trackingActive />);
  expect(fit).toHaveBeenCalled(); fit.mockClear();
  expect(() => view.unmount()).not.toThrow();
  expect(() => vi.runAllTimers()).not.toThrow();
  expect(fit).not.toHaveBeenCalled();
});

it("does not frame a detached container from a queued tracking callback", () => {
  const fit = vi.spyOn(L.Map.prototype, "fitBounds");
  const view = render(<ReteaMap {...props} trackingActive />);
  fit.mockClear(); view.container.remove();
  expect(() => vi.advanceTimersByTime(32)).not.toThrow();
  expect(fit).not.toHaveBeenCalled();
});

it("loads the packaged default marker and shadow URLs without changing divIcon markers", () => {
  const icon = new L.Icon.Default();
  expect(icon.createIcon().getAttribute("src")).toBe(icon.options.iconUrl);
  expect(icon.createShadow()?.getAttribute("src")).toBe(icon.options.shadowUrl);
  expect(icon.options.iconUrl).toMatch(/leaflet\/dist\/images\/marker-icon\.png$/);
  expect(icon.options.iconRetinaUrl).toMatch(/leaflet\/dist\/images\/marker-icon-2x\.png$/);
  expect(icon.options.shadowUrl).toMatch(/leaflet\/dist\/images\/marker-shadow\.png$/);
  const custom = L.divIcon({ className: "tracking-tablet", html: "<span></span>" }).createIcon();
  expect(custom.tagName).toBe("DIV");
  expect(custom.className).toBe("leaflet-marker-icon tracking-tablet");
});
