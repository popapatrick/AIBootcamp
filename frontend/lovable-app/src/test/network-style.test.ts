import { describe, expect, it } from "vitest";
import { halouriVizibile, stareElement, stilElement } from "@/lib/network-style";
import { citesteLegenda } from "@/lib/gis";

describe("GIS band and status rules", () => {
  const legenda = citesteLegenda({ benzi: [{ banda: "verde", culoare: "#123456", text: "Banda verde" }, { banda: "rosu", culoare: "#abcdef", text: "Banda roșie" }] });
  it.each([true, false])("uses API banda, never scor or origin, for points=%s", (punct) => {
    for (const scor of [null, 0, 0.3, 0.55, 0.8, 1]) {
      expect(stilElement({ banda: "verde", scor, origine: "generat_model", nivel: "in_model" }, punct, "scor", "2026-11-14", legenda).color).toBe("#123456");
    }
    expect(stilElement({ banda: "rosu", scor: 1 }, punct, "tip", "2026-11-14", legenda).color).toBe("#abcdef");
  });
  it("uses neutral gray for missing banda even with a high score", () => {
    expect(stilElement({ scor: 1 }, true, "scor", "2026-11-14", legenda).color).toBe("var(--gis-neutral)");
  });
  it("keeps ordinary lines full regardless of generated origin", () => {
    expect(stilElement({ origine: "generat_model", predictie: null }, false, "tip", "2026-11-14", legenda).dashArray).toBeUndefined();
  });
  it("uses prediction presence for dashed outlines but keeps band color and full nodes", () => {
    expect(stilElement({ predictie: {}, banda: "verde" }, true, "tip", "2026-11-14", legenda)).toMatchObject({ color: "#123456", dashArray: "6 6", fillOpacity: 0.9, shape: "circle" });
  });
  it("uses fixed thinner gray dashed retired lines", () => {
    expect(stilElement({ nivel: "scos_din_uz", banda: "verde" }, false, "tip", "2026-11-14", legenda)).toMatchObject({ color: "var(--gis-retired)", weight: 1, dashArray: "6 6" });
  });
  it("uses only the motor's boolean recent flag, never the 45-day calculation", () => {
    expect(stareElement({ nivel: "in_model", verificat_recent: true, ultima_verificare: "2020-01-01" }, "2026-10-31")).toBe("recent");
    expect(stareElement({ nivel: "in_model", verificat_recent: false, ultima_verificare: "2026-10-31" }, "2026-10-31")).toBe("static");
    expect(stareElement({ nivel: "in_model", ultima_verificare: "2026-10-31" }, "2026-10-31")).toBe("static");
  });
  it("treats human confirmation as verified only for in_model", () => {
    expect(stareElement({ nivel: "in_model", confirmat_de: "om" }, "2026-10-31")).toBe("recent");
    expect(stareElement({ nivel: "de_verificat", confirmat_de: "om" }, "2026-10-31")).toBe("conflict");
  });
  it("shows halos only from zoom 15", () => {
    expect(halouriVizibile(14)).toBe(false);
    expect(halouriVizibile(15)).toBe(true);
  });
  it("fills human-confirmed symbols", () => {
    expect(stilElement({ nivel: "predictie", confirmat_de: "om" }, true, "tip", "2026-10-31").fillOpacity).toBe(0.9);
  });
});
