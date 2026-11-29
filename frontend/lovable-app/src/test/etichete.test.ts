import { describe, expect, it } from "vitest";
import { dinRaport, etichetaElement, metodaLizibila, NOTA_PREDICTIE, semnExtractie } from "@/lib/etichete";

describe("semnExtractie", () => {
  it("mapează codurile cunoscute", () => {
    expect(semnExtractie("ai_cache")).toMatchObject({ text: "AI (cache)", clasa: "semn-ai-cache" });
    expect(semnExtractie("ai_api")).toMatchObject({ text: "AI (live)", clasa: "semn-ai-api" });
    expect(semnExtractie("ai_cli")).toMatchObject({ text: "AI (live)", clasa: "semn-ai-api" });
    expect(semnExtractie("ai_cli")?.tooltip).toContain("Claude Haiku");
    expect(semnExtractie("regex")).toMatchObject({ text: "Regex (simplificat)", clasa: "semn-regex" });
    expect(semnExtractie("regex")?.tooltip).toContain("ultima rezervă");
  });
  it("lipsă sau necunoscut -> null", () => {
    expect(semnExtractie(undefined)).toBeNull();
    expect(semnExtractie(null)).toBeNull();
    expect(semnExtractie("altceva")).toBeNull();
  });
});

describe("metodaLizibila", () => {
  it("traduce metodele cunoscute", () => {
    expect(metodaLizibila("traseu_strada_osm")).toBe("traseu pe străzi OSM");
    expect(metodaLizibila("lant_racordare")).toBe("lanț de racordare");
    expect(metodaLizibila("zona_mutata")).toBe("fire mutate");
    expect(metodaLizibila("pozitie_din_trace")).toBe("poziție din traseul GPS");
    expect(metodaLizibila("propunere_proprietate")).toBe("propunere din raport");
  });
  it("necunoscută -> text lizibil, lipsă -> —", () => {
    expect(metodaLizibila("metoda_noua")).toBe("metoda noua");
    expect(metodaLizibila(undefined)).toBe("—");
  });
});

describe("etichetaElement", () => {
  it("confirmat_de om are prioritate", () => {
    expect(etichetaElement({ confirmat_de: "om", nivel: "predictie", scor: 0.5 })).toBe("Confirmat de om");
  });
  it("predicție cu metodă lizibilă și scor", () => {
    expect(etichetaElement({ nivel: "predictie", scor: 0.62, predictie: { metoda: "traseu_strada_osm" } }))
      .toBe("Predicție · traseu pe străzi OSM · scor 0,62");
  });
  it("predicție fără metodă/scor -> —", () => {
    expect(etichetaElement({ nivel: "predictie" })).toBe("Predicție · — · scor —");
  });
  it("in_model atins de raport -> Din raport", () => {
    expect(etichetaElement({ nivel: "in_model", din_raport: true })).toBe("Din raport");
    expect(etichetaElement({ nivel: "in_model", confirmat_de: "raport" })).toBe("Din raport");
  });
  it("in_model obișnuit -> fără etichetă", () => {
    expect(etichetaElement({ nivel: "in_model" })).toBeNull();
    expect(dinRaport({})).toBe(false);
  });
  it("nota onestă menționează OSM și confirmarea", () => {
    expect(NOTA_PREDICTIE).toContain("OSM");
    expect(NOTA_PREDICTIE).toContain("confirmare");
  });
});
