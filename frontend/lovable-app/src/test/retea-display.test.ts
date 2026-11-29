import { describe, expect, it } from "vitest";
import { elementLaData } from "@/lib/retea";

describe("selected element at timeline date", () => {
  const history = [{ data: "2026-08-04", scor: 0.595 }, { data: "2026-10-27", scor: 0.642 }];
  const detail = { element_id: "A-T-002", scor: 0.642, nivel: "in_model", motive: [{ text: "latest" }], istoric: history };
  it("uses dated feature state while preserving endpoint history", () => {
    const feature = { element_id: "A-T-002", scor: 0.595, nivel: "de_verificat", motive: [{ text: "dated" }] };
    expect(elementLaData({ features: [{ properties: feature }] }, "A-T-002", detail)).toEqual({ ...feature, istoric: history });
  });
  it("returns no state when the element is absent at that date", () => {
    expect(elementLaData({ features: [{ properties: { element_id: "other" } }] }, "A-T-002", detail)).toBeNull();
  });
  it("does not inherit history from a previously selected element", () => {
    expect(elementLaData({ features: [{ properties: { element_id: "6948201", scor: 0.5 } }] }, "6948201", detail)?.istoric).toEqual([]);
  });
  it("uses the prediction engine id for retained history without replacing dated state", () => {
    const feature = { element_id: "N-new", id: "engine-N-new", nivel: "predictie", scor: 0.5 };
    expect(elementLaData({ features: [{ properties: feature }] }, "N-new", { id: "engine-N-new", scor: 0.9, istoric: history })).toEqual({ ...feature, istoric: history });
  });
});
