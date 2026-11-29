import { describe, expect, it } from "vitest";
import { campuriPas, corpRaport, elementeAtinse, exempluDiferit, faraPozitie, parametriTrace, pasiOrdonati, texteExemple } from "@/lib/rapoarte";

describe("report API rules", () => {
  it("uses text or the first string field in API examples", () => {
    expect(texteExemple([{ name: "ignored", text: "Report" }, { number: 2, report: "Fallback" }, {}, null])).toEqual(["Report", "Fallback"]);
  });
  it("does not repeat the previously generated example when another exists", () => {
    expect(exempluDiferit(["one", "two"], "one", () => 0)).toBe("two");
    expect(exempluDiferit(["one", "two"], "two", () => 0.99)).toBe("one");
  });
  it("handles empty or single-example lists", () => {
    expect(exempluDiferit([], "old")).toBeNull();
    expect(exempluDiferit(["one"], "one")).toBe("one");
    expect(texteExemple(null)).toEqual([]);
  });
  it("sends text and active source, preserving an explicitly selected optional date", () => {
    expect(corpRaport("report", "racordari", "")).toEqual({ text: "report", sursa: "racordari" });
    expect(corpRaport("demo", "mentenanta", "2026-10-29")).toEqual({ text: "demo", sursa: "mentenanta", data: "2026-10-29" });
  });
  it("collects touched elements from changes and modifications without duplicates", () => {
    expect(elementeAtinse({ elemente_atinse: ["N1"], schimbari: [{ element_id: "L1" }], modificari: [{ element_id: "N1" }, null] })).toEqual(["N1", "L1"]);
    expect(elementeAtinse({})).toEqual([]);
  });
  it("orders only returned pipeline steps and tolerates missing steps", () => {
    expect(pasiOrdonati({ pasi: [{ nume: "scor" }, { nume: "extractie" }, { nume: "potrivire" }] }).map((p) => p.nume)).toEqual(["extractie", "potrivire", "scor"]);
    expect(pasiOrdonati({})).toEqual([]);
  });
  it("places trace before a zone match", () => {
    expect(pasiOrdonati({ pasi: [{ nume: "potrivire", rezultat: { status: "zona" } }, { nume: "trace" }, { nume: "extractie" }] }).map((p) => p.nume)).toEqual(["extractie", "trace", "potrivire"]);
  });
  it("omits trace_params when no trace field is supplied", () => {
    expect(corpRaport("report", "racordari", "", parametriTrace({}, false))).toEqual({ text: "report", sursa: "racordari" });
    expect(corpRaport("report", "racordari", "", {})).not.toHaveProperty("trace_params");
  });
  it.each(["zgomot_m", "durata_oprire_min", "acoperire", "decalaj_m"] as const)("never sends the removed trace parameter %s", (camp) => {
    expect(corpRaport("report", "mentenanta", "2026-11-14", parametriTrace({ [camp]: "0" }, false))).toEqual({ text: "report", sursa: "mentenanta", data: "2026-11-14" });
  });
  it("sends dezactivat true only when checked", () => {
    expect(parametriTrace({}, true)).toEqual({ dezactivat: true });
    expect(parametriTrace({ zgomot_m: "12", durata_oprire_min: "3", acoperire: "0.8", decalaj_m: "-5" }, true)).toEqual({ zgomot_m: 12, durata_oprire_min: 3, acoperire: 0.8, decalaj_m: -5, dezactivat: true });
  });
  it("accepts coverage only between zero and one and rejects nonfinite input", () => {
    expect(parametriTrace({ acoperire: "0" }, false)).toEqual({ acoperire: 0 });
    expect(parametriTrace({ acoperire: "1" }, false)).toEqual({ acoperire: 1 });
    expect(parametriTrace({ acoperire: "1.01", zgomot_m: "NaN", decalaj_m: "Infinity" }, false)).toBeUndefined();
    expect(parametriTrace({ acoperire: "-0.01" }, false)).toBeUndefined();
  });
  it("normalizes pas and nume, placing geocodare immediately after extractie and retaining unknown steps", () => {
    expect(pasiOrdonati({ pasi: [{ pas: "custom", rezultat: { x: 4 } }, { pas: "scor" }, { nume: "trace" }, { pas: "geocodare" }, { pas: "extractie" }] }).map((p) => p.nume)).toEqual(["extractie", "geocodare", "trace", "scor", "custom"]);
  });
  it("reads geocoding fields directly, in rezultat and in detalii", () => {
    expect(campuriPas({ pas: "geocodare", lat: 44.281738, detalii: { lon: 26.064996 }, rezultat: { precizie_m: 85, detalii: { acuratete: 0.8 } } })).toMatchObject({ lat: 44.281738, lon: 26.064996, precizie_m: 85, acuratete: 0.8 });
  });
  it.each(["necunoscut", "in_afara_zonei"])("flags geocoding without a position for %s", (status) => {
    expect(faraPozitie({ pas: "geocodare", rezultat: { status } })).toBe(true);
    expect(faraPozitie({ pas: "geocodare", detalii: { metoda: status } })).toBe(true);
    expect(faraPozitie({ pas: "geocodare", status: "gasit" })).toBe(false);
  });
});
