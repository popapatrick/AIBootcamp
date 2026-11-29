import L from "leaflet";
import { analizaHarta, bandaIntrare, cautareStrada, finit, geometriePredictii, idCandidat, listaObiecte, lungimeFereastra, pozitieElement, punctHarta, traseuHarta } from "@/lib/explicatii-harta";
import { bandaElement, type Legenda } from "@/lib/gis";
import { obiect, type Obiect } from "@/lib/rapoarte";
import { textApi } from "@/lib/standardizare";

const escape = (v: unknown) => String(v ?? "—").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" } as Record<string, string>)[c] ?? c);
export const mapToken = (v: string) => v.replace(/var\((--[\w-]+)\)/g, (_, name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim());
export type VizualizareHarta = { rezultat: Obiect; data: string; key: number; focus: boolean };

export function deseneazaExplicatii(map: L.Map, result: Obiect, geo: Obiect, legenda: Legenda | null, onSelect: (id: string) => void) {
  const group = L.layerGroup();
  const blue = mapToken("var(--traseu)"), gray = mapToken("var(--muted-foreground)");
  const color = mapToken(bandaElement({ banda: bandaIntrare(result) }, legenda).culoare);
  const pane = "network-analysis";
  const label = (pos: L.LatLngExpression, text: unknown) => L.marker(pos, { pane: "network-labels", interactive: false, keyboard: false, icon: L.divIcon({ className: "analysis-label", iconSize: [1, 1], html: `<span>${escape(text)}</span>` }) }).addTo(group);
  const line = (v: unknown, options: L.PolylineOptions, caption?: unknown) => {
    const points = traseuHarta(v);
    if (points.length < 2) return null;
    const l = L.polyline(points, { pane, interactive: false, ...options }).addTo(group);
    const mid = points[Math.floor(points.length / 2)];
    if (caption != null && mid) label(mid, caption);
    return l;
  };
  const s = cautareStrada(result);
  let windowLine: L.Polyline | null = null;
  if (s) {
    const pos = punctHarta(s["punct"]);
    if (pos) {
      const size = lungimeFereastra(s), title = `Fereastră ${textApi(s.strada)}, ${size == null ? "—" : size} m`;
      windowLine = line(s["linie"], { color: blue, opacity: 0.25, weight: 30 * Math.pow(2, map.getZoom() - 17), lineCap: "round" }, title);
      if (!windowLine && finit(s["precizie_m"]) && s["precizie_m"] >= 0) L.circle(pos, { pane, interactive: false, radius: s["precizie_m"], color: blue, weight: 0, fillColor: blue, fillOpacity: 0.25 }).bindTooltip(escape(title), { permanent: true, className: "network-tooltip" }).addTo(group);
      if (finit(s["precizie_m"]) && s["precizie_m"] >= 0) L.circle(pos, { pane, interactive: false, radius: s["precizie_m"], color: blue, weight: 1, fill: false }).addTo(group);
      L.circleMarker(pos, { pane, interactive: false, radius: 4, color: blue, weight: 1, fillColor: blue, fillOpacity: 1 }).addTo(group);
    }
    for (const anchor of listaObiecte(s["ancore"])) {
      const p = pozitieElement(anchor, geo);
      if (p) { L.circleMarker(p, { pane, interactive: false, radius: 3, color: gray, fillColor: gray, fillOpacity: 1, weight: 1 }).addTo(group); if (anchor["numar"] != null) label(p, anchor["numar"]); }
    }
    const chosenId = idCandidat(s["ales"]);
    const candidates = [...listaObiecte(s["candidati"])];
    if (chosenId !== "—" && !candidates.some((c) => idCandidat(c) === chosenId)) candidates.push(typeof s["ales"] === "object" ? obiect(s["ales"]) : { element_id: chosenId });
    for (const c of candidates) {
      const p = pozitieElement(c, geo), id = idCandidat(c);
      if (!p) continue;
      const chosen = id !== "—" && id === chosenId;
      const feature = listaObiecte(geo.features).find((f) => idCandidat(f.properties) === id);
      const fill = mapToken(bandaElement({ banda: c["banda"] ?? obiect(s["ales"])["banda"] ?? feature?.properties?.banda }, legenda).culoare);
      L.circleMarker(p, { pane: "network-candidates", interactive: false, radius: 10, weight: 1.5, color: blue, fillColor: fill, fillOpacity: chosen ? 1 : 0 }).addTo(group);
      const marker = L.circleMarker(p, { pane: "network-candidates", radius: 16, weight: 0, opacity: 0, fillOpacity: 0 }).bindTooltip(escape(chosen ? `${id} · ales` : id), { className: "network-tooltip" }).addTo(group);
      if (chosen) label(p, "ales");
      if (id !== "—") marker.on("click", () => onSelect(id));
      marker.on("add", () => { const el = marker.getElement(); el?.setAttribute("role", "button"); el?.setAttribute("tabindex", "0"); el?.setAttribute("aria-label", `Identifică ${id}`); el?.addEventListener("keydown", (e) => { if (["Enter", " "].includes((e as KeyboardEvent).key)) { e.preventDefault(); if (id !== "—") onSelect(id); } }); });
    }
  }
  const a = analizaHarta(result);
  if (a) {
    const chosen = obiect(a["ales"]), points = traseuHarta(chosen["traseu"]);
    for (const alt of listaObiecte(a["alternative"])) line(alt["traseu"], { color: gray, weight: 1.5, opacity: 0.8 }, alt.motiv);
    line(chosen["traseu"], { color, weight: 5, dashArray: "7 7", opacity: 1 });
    for (const [key, filled] of [["stalpi_noi", true], ["stalpi_reutilizati", false]] as const) {
      for (const pole of Array.isArray(a[key] ?? chosen[key]) ? a[key] ?? chosen[key] : []) {
        // Pole positions must be supplied by this step, not guessed from counts or IDs.
        const p = obiect(pole);
        const pos = punctHarta(p["punct"] ?? p["pozitie"] ?? pole);
        if (pos) L.circleMarker(pos, { pane, interactive: false, radius: 5, color, weight: 2, fillColor: color, fillOpacity: filled ? 1 : 0 }).addTo(group);
      }
    }
    const target = punctHarta(a["tinta"]), end = points.at(-1);
    if (target && end) L.polyline([end, target], { pane, interactive: false, color, weight: 3 }).addTo(group);
    if (String(result.eticheta).replaceAll("_", " ").toLowerCase() === "mutare fire") {
      const focus = obiect(result["focus"]), zone = obiect(a["zona"]);
      const center = punctHarta(a.centru ?? zone.centru ?? focus.centru ?? focus);
      const radius = a.raza_m ?? a["raza"] ?? zone.raza_m ?? focus.raza_m ?? focus["raza"];
      if (center && finit(radius) && radius > 0) L.circle(center, { pane, interactive: false, radius, color: mapToken("var(--destructive)"), weight: 1, fill: false }).addTo(group);
      const ids = new Set(listaObiecte(result.schimbari).filter((c) => ["marcat", "de verificat", "de_verificat"].includes(String(c.ce))).map(idCandidat));
      const features = listaObiecte(geometriePredictii(geo).features).filter((f) => ids.has(idCandidat(f.properties)));
      if (features.length) L.geoJSON(features as any, { pane, interactive: false, style: { color: mapToken("var(--destructive)"), weight: 9, opacity: 0.8, fill: false } }).addTo(group);
    }
  }
  const resizeWindow = () => windowLine?.setStyle({ weight: 30 * Math.pow(2, map.getZoom() - 17) });
  map.on("zoomend", resizeWindow);
  return { group, remove: () => { group.remove(); map.off("zoomend", resizeWindow); } };
}

export function deseneazaAlternative(map: L.Map, feature: Obiect, legenda: Legenda | null) {
  const group = L.layerGroup().addTo(map), gray = mapToken("var(--muted-foreground)");
  for (const alt of listaObiecte(obiect(feature.properties?.predictie)["alternative"])) {
    const points = traseuHarta(alt["traseu"]);
    if (points.length >= 2) L.polyline(points, { pane: "network-analysis", color: gray, weight: 1.5, interactive: false }).bindTooltip(escape(alt.motiv), { permanent: true, className: "network-tooltip" }).addTo(group);
  }
  return group;
}
