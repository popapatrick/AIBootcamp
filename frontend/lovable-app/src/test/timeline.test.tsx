import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EvenimentePanel from "@/components/EvenimentePanel";
import { CacheInstantanee, dataEveniment, indiceEveniment, intrariEvenimente, programeazaEveniment } from "@/lib/timeline";

let intersect: IntersectionObserverCallback;
const scrollTo = vi.fn();
beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", class {
    constructor(cb: IntersectionObserverCallback) { intersect = cb; }
    observe() {} disconnect() {}
  });
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  HTMLElement.prototype.scrollTo = scrollTo;
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.clearAllMocks(); vi.useRealTimers(); });

describe("event timeline rules", () => {
  it("reads only the latest entry after exactly 150 ms without an active-entry change", () => {
    vi.useFakeTimers();
    const first = vi.fn(), latest = vi.fn();
    const timer = programeazaEveniment(null, first);
    vi.advanceTimersByTime(149); expect(first).not.toHaveBeenCalled();
    programeazaEveniment(timer, latest);
    vi.advanceTimersByTime(149); expect(latest).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1); expect(latest).toHaveBeenCalledTimes(1); expect(first).not.toHaveBeenCalled();
  });
  it("preserves a single active entry after the event list is refreshed by a report", () => {
    const events = intrariEvenimente([{ data: "2026-11-12", event_id: "A" }, { data: "2026-11-14", event_id: "B" }]);
    const onActiv = vi.fn(), onExplica = vi.fn();
    const view = render(<EvenimentePanel evenimente={events} selectie={{ index: 0, key: 1 }} onActiv={onActiv} onExplica={onExplica} />);
    const refreshed = [...events, { data: "2026-11-14", event_id: "new-report" }];
    view.rerender(<EvenimentePanel evenimente={refreshed} selectie={{ index: 2, key: 2 }} onActiv={onActiv} onExplica={onExplica} />);
    expect(onActiv).toHaveBeenLastCalledWith(refreshed[2], 2);
    expect(view.container.querySelectorAll("[aria-current=true]").length).toBe(1);
  });
  it("orders all entries chronologically, preserving same-day order and missing dates", () => {
    const events = intrariEvenimente([{ data: "2026-11-14", event_id: "B" }, { data: "2026-11-12", event_id: "A" }, { data: "2026-11-14", event_id: "C" }, { event_id: "missing" }, null]);
    expect(events.map((e) => e.event_id)).toEqual(["A", "B", "C", "missing"]);
    expect(dataEveniment(events[3] ?? null)).toBeNull();
    expect(dataEveniment({ data: "2026-02-31" })).toBeNull();
  });
  it("starts at the last entry, resets to first for scenarios and finds a report event by id", () => {
    const events = intrariEvenimente([{ data: "2026-11-12", event_id: "A" }, { data: "2026-11-14", event_id: "B" }]);
    expect(indiceEveniment(events, "ultima", null)).toBe(1);
    expect(indiceEveniment(events, "prima", events[1] ?? null)).toBe(0);
    expect(indiceEveniment(events, "ultima", null, "A")).toBe(0);
    expect(indiceEveniment([], "ultima", null)).toBe(-1);
  });
  it("isolates cached snapshots by scenario/date and invalidates only the written scenario", () => {
    const cache = new CacheInstantanee();
    cache.set("normal", "2026-11-14", { features: ["normal"] });
    cache.set("extrem", "2026-11-14", { features: ["extreme"] });
    expect(cache.get("normal", "2026-11-14")).toEqual({ features: ["normal"] });
    expect(cache.get("normal", "2026-11-13")).toBeUndefined();
    cache.clear("normal");
    expect(cache.get("normal", "2026-11-14")).toBeUndefined();
    expect(cache.get("extrem", "2026-11-14")).toEqual({ features: ["extreme"] });
    cache.clear(); expect(cache.get("extrem", "2026-11-14")).toBeUndefined();
  });
  it("activates a centered entry without explaining it or remounting the card list", () => {
    const events = intrariEvenimente([{ data: "2026-11-12", event_id: "A" }, { data: "2026-11-14", event_id: "B" }]);
    const onActiv = vi.fn(), onExplica = vi.fn();
    const { container } = render(<EvenimentePanel evenimente={events} selectie={{ index: 1, key: 1 }} onActiv={onActiv} onExplica={onExplica} />);
    expect(onActiv).toHaveBeenLastCalledWith(events[1], 1);
    const cards = [...container.querySelectorAll("article")];
    const target = cards[0]; if (!target) throw new Error("Missing event");
    const rect = target.getBoundingClientRect();
    intersect([{ target, isIntersecting: true, boundingClientRect: rect, intersectionRect: rect, intersectionRatio: 1, rootBounds: null, time: 0 }], {} as IntersectionObserver);
    expect(onActiv).toHaveBeenLastCalledWith(events[0], 0);
    expect(onExplica).not.toHaveBeenCalled();
    expect([...container.querySelectorAll("article")]).toEqual(cards);
    fireEvent.keyDown(screen.getByRole("region", { name: "Lista evenimentelor" }), { key: "ArrowDown" });
    expect(onActiv).toHaveBeenLastCalledWith(events[1], 1);
  });
  it("ignores entry navigation while a scenario is loading", () => {
    const onActiv = vi.fn();
    render(<EvenimentePanel evenimente={intrariEvenimente([{ data: "2026-11-14" }])} selectie={{ index: 0, key: 1 }} onActiv={onActiv} onExplica={vi.fn()} disabled />);
    fireEvent.keyDown(screen.getByRole("region", { name: "Lista evenimentelor" }), { key: "ArrowDown" });
    expect(onActiv).not.toHaveBeenCalled();
  });
});
