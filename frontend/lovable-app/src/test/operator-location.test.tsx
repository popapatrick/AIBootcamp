import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import RacordarePanel from "@/components/actiuni/RacordarePanel";
import { corpActiune, locatieOperatorDemo, type Loc } from "@/lib/actiuni";
import { scrierePermisa } from "@/lib/scenarii";

const locatie = { lat: 44.281738, lon: 26.064996, precizie_m: 85, simulata: true, zona: "Liviu Rebreanu" };
const descriere = "Strada X colț cu Strada Y";
const raspuns = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); localStorage.clear(); });

describe("simulated operator contract", () => {
  it("URL-encodes the description and retains the engine location and precision", async () => {
    const fetchMock = vi.fn().mockResolvedValue(raspuns({ ...locatie, indicii: [{ tip: "strada", valoare: "X", gasit: true }] }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await locatieOperatorDemo("/api", descriere);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(`/api/locatie-operator-demo?text=${encodeURIComponent(descriere)}`);
    expect(result).toMatchObject({ ok: true, locatie: { lat: 44.281738, lon: 26.064996, precizie_m: 85, zona: "Liviu Rebreanu" }, indicii: [{ gasit: true }] });
  });
  it("sends the simulated location without a click location or unrelated engine fields", () => {
    expect(corpActiune("cerere", "racordari", "2026-11-14", { locatie_operator: locatie })).toEqual({
      text: "cerere", sursa: "racordari", data: "2026-11-14", locatie_operator: locatie,
    });
  });
  it("gives click location priority and omits the operator location", () => {
    expect(corpActiune("cerere", "racordari", "", { locatie: { lat: 44, lon: 26 }, locatie_operator: locatie })).toEqual({ text: "cerere", sursa: "racordari", locatie: { lat: 44, lon: 26 } });
  });
  it("keeps tablet bodies trace-only", () => {
    const trace = [{ t: "2026-11-14T09:00:00", lat: 44, lon: 26 }];
    expect(corpActiune("tabletă", "mentenanta", "2026-11-14", { trace })).toEqual({ text: "tabletă", sursa: "mentenanta", data: "2026-11-14", trace });
  });
  it("keeps 422 object details and hints without producing a location", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(raspuns({ detail: { mesaj: "Nu există indicii", indicii: [{ tip: "strada", valoare: "X", gasit: false }] } }, 422)));
    const result = await locatieOperatorDemo("/api", descriere);
    expect(result).toEqual({ ok: false, mesaj: "Nu există indicii", indicii: [{ tip: "strada", valoare: "X", gasit: false }], cereClic: true });
  });
  it("does not invent precision or zone when omitted", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(raspuns({ lat: 44, lon: 26 })));
    expect(await locatieOperatorDemo("/api", descriere)).toEqual({ ok: true, locatie: { lat: 44, lon: 26, precizie_m: null, zona: null }, indicii: [] });
  });
  it("rejects coordinates missing from a successful response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(raspuns({ zona: "X" })));
    expect(await locatieOperatorDemo("/api", descriere)).toMatchObject({ ok: false, cereClic: false });
  });
  it("handles network failure without a location", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await locatieOperatorDemo("/api", descriere)).toMatchObject({ ok: false, indicii: [], cereClic: false });
  });
});

function montare(readOnly = false) {
  let clic: ((loc: Loc) => void) | null = null;
  const harta = { setOverlay: vi.fn(), setClic: vi.fn((cb: ((loc: Loc) => void) | null) => { clic = cb; }) };
  const props = { harta, readOnly, data: "2026-11-14", onSucces: vi.fn().mockResolvedValue({ features: [] }), onVezi: vi.fn(), onInchide: vi.fn() };
  render(<RacordarePanel {...props} />);
  return { harta, click: (loc: Loc) => { if (!clic) throw new Error("Click mode is inactive"); act(() => clic?.(loc)); } };
}

describe("operator location interaction rules", () => {
  it("requires a nonempty description before lookup", () => {
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    montare();
    const button = screen.getByRole("button", { name: "Folosește locația operatorului (simulată)" });
    expect(button).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Unde e casa (descrierea operatorului)"), { target: { value: "  " } });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Unde e casa (descrierea operatorului)"), { target: { value: descriere } });
    expect(button).toBeEnabled();
  });
  it("uses the shared extreme scenario permission for lookup and submit", () => {
    montare(!scrierePermisa("extrem"));
    fireEvent.change(screen.getByLabelText("Unde e casa (descrierea operatorului)"), { target: { value: descriere } });
    expect(screen.getByRole("button", { name: "Folosește locația operatorului (simulată)" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Trimite cererea" })).toBeDisabled();
  });
  it("replaces the simulated overlay with a click and sends only the clicked location", async () => {
    localStorage.setItem("API_BASE", "/api");
    const fetchMock = vi.fn().mockResolvedValueOnce(raspuns(locatie)).mockResolvedValueOnce(raspuns({ event_id: "R1" }));
    vi.stubGlobal("fetch", fetchMock);
    const panel = montare();
    fireEvent.change(screen.getByLabelText("Unde e casa (descrierea operatorului)"), { target: { value: descriere } });
    fireEvent.click(screen.getByRole("button", { name: "Folosește locația operatorului (simulată)" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Trimite cererea" })).toBeEnabled());
    await waitFor(() => expect(panel.harta.setOverlay.mock.calls.at(-1)?.[0]).toMatchObject({ operator: { lat: 44.281738, precizie_m: 85 }, clic: null }));
    panel.click({ lat: 44.3, lon: 26.1 });
    expect(panel.harta.setOverlay.mock.calls.at(-1)?.[0]).toMatchObject({ operator: null, clic: { lat: 44.3, lon: 26.1 } });
    fireEvent.click(screen.getByRole("button", { name: "Trimite cererea" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    const body = JSON.parse(fetchMock.mock.calls[1]?.[1].body);
    expect(body.locatie).toEqual({ lat: 44.3, lon: 26.1 });
    expect(body).not.toHaveProperty("locatie_operator");
  });
  it("ignores a lookup superseded by a map click", async () => {
    localStorage.setItem("API_BASE", "/api");
    let resolve: ((response: Response) => void) | undefined;
    const fetchMock = vi.fn().mockImplementation(() => new Promise<Response>((r) => { resolve = r; }));
    vi.stubGlobal("fetch", fetchMock);
    const panel = montare();
    fireEvent.change(screen.getByLabelText("Unde e casa (descrierea operatorului)"), { target: { value: descriere } });
    fireEvent.click(screen.getByRole("button", { name: "Folosește locația operatorului (simulată)" }));
    const signal = fetchMock.mock.calls[0]?.[1].signal;
    panel.click({ lat: 44.3, lon: 26.1 });
    expect(signal.aborted).toBe(true);
    await act(async () => { resolve?.(raspuns(locatie)); });
    expect(panel.harta.setOverlay.mock.calls.at(-1)?.[0]).toMatchObject({ operator: null, clic: { lat: 44.3, lon: 26.1 } });
  });
  it("cancels lookup when the panel closes", () => {
    localStorage.setItem("API_BASE", "/api");
    const fetchMock = vi.fn().mockImplementation(() => new Promise(() => {})); vi.stubGlobal("fetch", fetchMock);
    montare();
    fireEvent.change(screen.getByLabelText("Unde e casa (descrierea operatorului)"), { target: { value: descriere } });
    fireEvent.click(screen.getByRole("button", { name: "Folosește locația operatorului (simulată)" }));
    const signal = fetchMock.mock.calls[0]?.[1].signal;
    cleanup();
    expect(signal.aborted).toBe(true);
  });
});
