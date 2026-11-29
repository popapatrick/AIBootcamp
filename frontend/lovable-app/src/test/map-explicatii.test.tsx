import L from "leaflet";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ReteaMap from "@/components/ReteaMap";
import TimelineOrizontal from "@/components/TimelineOrizontal";
import { citesteLegenda } from "@/lib/gis";
import { deseneazaExplicatii } from "@/components/map-explicatii";

const svg = L.Browser.svg;
beforeEach(() => { vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} }); Object.defineProperty(L.Browser, "svg", { value: true, configurable: true }); vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList); HTMLElement.prototype.scrollTo = vi.fn(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); Object.defineProperty(L.Browser, "svg", { value: svg, configurable: true }); });
const legend = citesteLegenda({ benzi: [{ banda: "verde", culoare: "#168342", text: "API" }] });
const points = [[44, 26], [44.1, 26], [44.1, 26.1]];
const geo = { type: "FeatureCollection", features: [{ type: "Feature", properties: { element_id: "R", tip_element: "tronson", banda: "verde", scor: 0.1, predictie: { traseu: points, alternative: [{ traseu: [[44, 26], [44, 26.1]], motiv: "API" }] } }, geometry: { type: "LineString", coordinates: [[26, 44], [26.1, 44.1]] } }] };
describe("map explanation lifecycle", () => {
  it("uses the supplied bent route and shows feature alternatives only when selected", () => {
    const add = vi.spyOn(L.Polyline.prototype, "onAdd");
    const props = { data: geo, colorare: "scor" as const, selectedDate: "2026-11-15", legenda: legend };
    const view = render(<ReteaMap {...props} />);
    const normal = add.mock.contexts.find((l) => l instanceof L.Polyline && l.options.pane === "network-lines");
    if (!(normal instanceof L.Polyline)) throw new Error("No route");
    expect(normal.getLatLngs()).toEqual(points.map((p) => L.latLng(p[0] ?? 0, p[1] ?? 0)));
    expect(normal.options.color).toBe("#168342"); expect(normal.options.weight).toBe(4);
    expect(add.mock.contexts.filter((l) => l instanceof L.Polyline && l.options.pane === "network-analysis")).toHaveLength(0);
    view.rerender(<ReteaMap {...props} selectedId="R" />);
    const alt = add.mock.contexts.find((l) => l instanceof L.Polyline && l.options.pane === "network-analysis");
    if (!(alt instanceof L.Polyline)) throw new Error("No selected alternative");
    const map = add.mock.calls[add.mock.contexts.indexOf(alt)]?.[0];
    if (!map) throw new Error("No map");
    expect(map.hasLayer(alt)).toBe(true);
    view.rerender(<ReteaMap {...props} selectedId={null} />); expect(map.hasLayer(alt)).toBe(false);
  });
  it("does not draw incomplete steps and removes complete drawings when the sheet closes", () => {
    const add = vi.spyOn(L.Polyline.prototype, "onAdd");
    const props = { data: { type: "FeatureCollection", features: [] }, colorare: "scor" as const, selectedDate: "2026-11-15", legenda: legend };
    const view = render(<ReteaMap {...props} vizualizare={{ key: 1, data: "2026-11-15", focus: false, rezultat: { pasi: [{ pas: "cautare_strada", punct: null }, { pas: "analiza_harta", ales: { traseu: null } }] } }} />);
    expect(add).not.toHaveBeenCalled();
    view.rerender(<ReteaMap {...props} vizualizare={{ key: 2, data: "2026-11-15", focus: false, rezultat: { decizie: { banda: "verde" }, pasi: [{ pas: "analiza_harta", ales: { traseu: points } }] } }} />);
    expect(add).toHaveBeenCalledTimes(1);
    const route = add.mock.contexts[0], map = add.mock.calls[0]?.[0];
    if (!(route instanceof L.Polyline) || !map) throw new Error("No analysis route");
    expect(route.options.weight).toBe(5); expect(route.options.color).toBe("#168342");
    view.rerender(<ReteaMap {...props} vizualizare={null} />); expect(map.hasLayer(route)).toBe(false);
  });
  it("uses a precision circle only when a complete street step lacks its window line", () => {
    const add = vi.spyOn(L.Circle.prototype, "onAdd");
    render(<ReteaMap data={{ type: "FeatureCollection", features: [] }} colorare="scor" selectedDate="2026-11-15" vizualizare={{ key: 1, data: "2026-11-15", focus: false, rezultat: { pasi: [{ pas: "cautare_strada", punct: [44, 26], precizie_m: 25, linie: null }] } }} />);
    expect(add).toHaveBeenCalledTimes(2);
    for (const c of add.mock.contexts) { if (!(c instanceof L.Circle)) throw new Error("Not a circle"); expect(c.getRadius()).toBe(25); }
  });
  it("draws the street window at 25 percent opacity and 30px at zoom 17, scaling with zoom", () => {
    const el = document.createElement("div"); document.body.appendChild(el);
    const map = L.map(el).setView([44, 26], 17); map.createPane("network-analysis"); map.createPane("network-candidates"); map.createPane("network-labels");
    const result = deseneazaExplicatii(map, { pasi: [{ pas: "cautare_strada", punct: [44, 26], linie: [[44, 26], [44.1, 26.1]] }] }, { features: [] }, legend, vi.fn());
    const lines = result.group.getLayers().filter((l): l is L.Polyline => l instanceof L.Polyline);
    expect(lines[0]?.options.opacity).toBe(0.25); expect(lines[0]?.options.weight).toBe(30);
    map.setZoom(18, { animate: false }); expect(lines[0]?.options.weight).toBe(60);
    result.remove(); map.remove(); el.remove();
  });
  it("draws moving-wire affected segments in red and omits a zone without supplied center/radius", () => {
    const el = document.createElement("div"); document.body.appendChild(el);
    const map = L.map(el).setView([44, 26], 17); map.createPane("network-analysis"); map.createPane("network-labels");
    const circles = vi.spyOn(L.Circle.prototype, "onAdd");
    const result = deseneazaExplicatii(map, { eticheta: "mutare_fire", decizie: { banda: "verde" }, schimbari: [{ element_id: "R", ce: "de verificat" }], pasi: [{ pas: "analiza_harta", ales: { traseu: points } }] }, geo, legend, vi.fn());
    result.group.addTo(map);
    expect(circles).not.toHaveBeenCalled();
    const lines: L.Polyline[] = []; result.group.eachLayer((l) => { if (l instanceof L.GeoJSON) l.eachLayer((inner) => { if (inner instanceof L.Polyline) lines.push(inner); }); });
    expect(lines).toHaveLength(1); expect(lines[0]?.options.weight).toBe(9);
    result.remove(); map.remove(); el.remove();
  });
});
describe("horizontal point navigation", () => {
  it("activates the adjacent event with left/right and blocks it while loading", () => {
    const events = [{ data: "2026-11-14", eticheta: "A" }, { data: "2026-11-15", eticheta: "B" }], select = vi.fn();
    const props = { evenimente: events, activ: events[1] ?? null, selectie: { index: 1, key: 1 }, onActiv: select, onExplica: vi.fn(), legenda: null };
    const view = render(<TimelineOrizontal {...props} disabled={false} />);
    const axis = view.getByRole("region", { name: "Axa timpului" });
    fireEvent.keyDown(axis, { key: "ArrowLeft" }); expect(select).toHaveBeenLastCalledWith(events[0], 0);
    select.mockClear(); view.rerender(<TimelineOrizontal {...props} disabled />);
    fireEvent.keyDown(axis, { key: "ArrowLeft" }); expect(select).not.toHaveBeenCalled();
  });
});
