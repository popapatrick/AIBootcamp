import { describe, expect, it } from "vitest";
import { predictieSlaba } from "@/lib/etichete";
import { zonaPrototip } from "@/lib/network-style";

describe("prototype API display data", () => {
  it("shows weak prediction details only for boolean true", () => {
    expect(predictieSlaba({ slaba: true, treapta: 2 })).toEqual({ treapta: 2 });
    expect(predictieSlaba({ slaba: false, treapta: 2 })).toBeNull();
    expect(predictieSlaba({ slaba: "true" })).toBeNull();
    expect(predictieSlaba(undefined)).toBeNull();
  });
  it("accepts only integer tiers from 1 to 4", () => {
    for (const treapta of [1, 2, 3, 4]) expect(predictieSlaba({ slaba: true, treapta })).toEqual({ treapta });
    for (const treapta of [undefined, 0, 5, 1.5, "2"]) expect(predictieSlaba({ slaba: true, treapta })).toEqual({ treapta: null });
  });
  it("preserves API boundary center and radius in meters", () => {
    expect(zonaPrototip({ zona: { centru: { lat: 44.281738, lon: 26.064996 }, raza_m: 1800 } })).toEqual({ centru: { lat: 44.281738, lon: 26.064996 }, raza_m: 1800 });
  });
  it("never fabricates missing or invalid prototype boundaries", () => {
    for (const zona of [undefined, {}, { centru: { lat: 44 }, raza_m: 100 }, { centru: { lat: 95, lon: 26 }, raza_m: 100 }, { centru: { lat: 44, lon: 26 }, raza_m: -1 }, { centru: { lat: 44, lon: 26 }, raza_m: NaN }]) expect(zonaPrototip({ zona })).toBeNull();
  });
});
