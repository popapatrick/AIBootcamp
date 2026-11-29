import L from "leaflet";
import { bandaElement, type Legenda } from "@/lib/gis";
import { numar, type Obiect } from "@/lib/rapoarte";
import { textApi } from "@/lib/standardizare";
import { ariaOprire, coordTracking, numarTracking, opririTracking, opririVizibile, pozitieTracking, puncteGps } from "@/lib/tracking";

const esc = (v: unknown) => textApi(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] ?? c));
const css = (v: string) => v.replace(/var\((--[\w-]+)\)/g, (_, n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim());
export function popupOprire(s: Obiect, legenda: Legenda | null) {
  const before = bandaElement({ banda: s["banda_inainte"] }, legenda), after = bandaElement({ banda: s["banda_dupa"] }, legenda);
  const dot = (band: typeof before) => `<span class="event-band-dot" style="background:${esc(css(band.culoare))}" title="${esc(band.text)}"></span>`;
  const arrow = s["banda_inainte"] != null && s["banda_dupa"] != null && s["banda_inainte"] !== s["banda_dupa"] ? `<span class="tracking-band-transition" style="--tracking-before:${esc(css(before.culoare))};--tracking-after:${esc(css(after.culoare))}">→</span>` : "→";
  if (s.tip === "validare") return `<b>${esc(s.eticheta)}</b><br/>${esc(s.element_id)}<br/>Oprire ${esc(numarTracking(s.durata_min))} min la ${esc(numarTracking(s.distanta_m))} m<br/>Scor ${dot(before)} ${numar(s.scor_inainte)} ${arrow} ${dot(after)} ${numar(s.scor_dupa)}`;
  if (s.tip === "stalp_presupus") return `<b>${esc(s.eticheta)}</b><br/>Scor ${dot(after)} ${numar(s.scor_dupa)}`;
  return null;
}
/** Separate temporary panes never alter network bands or layer membership. */
export function deseneazaTracking(map: L.Map, tura: Obiect, rezultat: Obiect | null, geo: Obiect, legenda: Legenda | null) {
  for (const [name, z] of [["tracking-route", 450], ["tracking-stops", 460], ["tracking-tablet", 470]] as const) if (!map.getPane(name)) map.createPane(name).style.zIndex = String(z);
  const group = L.layerGroup().addTo(map), stops = L.layerGroup().addTo(group), points = puncteGps(tura);
  const ll = points.map((p) => [p.lat, p.lon] as [number, number]);
  const blue = css("var(--traseu)");
  if (ll.length >= 2) L.polyline(ll, { pane: "tracking-route", color: blue, weight: 2, interactive: false }).addTo(group);
  const trail = L.polyline([], { pane: "tracking-route", color: blue, weight: 5, interactive: false }).addTo(group);
  const start = points[0];
  if (start) L.marker([start.lat, start.lon], { pane: "tracking-route", keyboard: false, interactive: false, icon: L.divIcon({ className: "tracking-start", iconSize: [14, 14], iconAnchor: [7, 7], html: "<span></span>" }) }).bindTooltip("Start", { className: "network-tooltip" }).addTo(group);
  const tablet = start ? L.marker([start.lat, start.lon], { pane: "tracking-tablet", keyboard: false, interactive: false, icon: L.divIcon({ className: "tracking-tablet", iconSize: [20, 20], iconAnchor: [10, 10], html: "<span></span>" }) }).bindTooltip("Tabletă", { className: "network-tooltip" }).addTo(group) : null;
  const rendered = new Map<Obiect, L.LayerGroup>();
  const allStops = opririTracking(rezultat);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const update = (secunde: number) => {
    const visible = new Set(allStops.filter((s) => typeof s["t_ajungere"] === "number" && secunde >= s["t_ajungere"]));
    for (const [s, g] of rendered) if (!visible.has(s)) { g.remove(); rendered.delete(s); }
    for (const s of visible) {
      if (rendered.has(s) || !coordTracking(s)) continue;
      const g = L.layerGroup().addTo(stops); rendered.set(s, g);
      const known = ["validare", "stalp_presupus", "scurta", "neclara"].includes(s.tip);
      const symbol = known ? s.tip : "neclara";
      const marker = L.marker([s.lat, s.lon], { pane: "tracking-stops", keyboard: true, icon: L.divIcon({ className: "tracking-stop", iconSize: [32, 32], iconAnchor: [16, 16], html: `<span class="tracking-stop-symbol stop-${symbol}"></span>` }) }).addTo(g);
      const html = popupOprire(s, legenda);
      if (html) marker.bindPopup(html, { className: "network-result-popup" });
      marker.bindTooltip(esc(s.tip === "neclara" ? s.motiv : s.eticheta), { className: "network-tooltip", permanent: s.tip === "validare", direction: "top" });
      const el = marker.getElement();
      if (el) { el.setAttribute("aria-label", ariaOprire(s)); el.setAttribute("title", textApi(s.tip === "neclara" ? s.motiv : s.eticheta)); el.setAttribute("role", html ? "button" : "img"); el.setAttribute("tabindex", "0"); el.addEventListener("focus", () => marker.openTooltip()); el.addEventListener("blur", () => { if (s.tip !== "validare") marker.closeTooltip(); }); el.addEventListener("keydown", (e) => { if (["Enter", " "].includes(e.key)) { e.preventDefault(); if (html) marker.openPopup(); } }); }
      if (s.tip === "stalp_presupus" && s["legatura_id"] != null) {
        const f = Array.isArray(geo.features) ? geo.features.find((f) => String(f?.properties?.element_id) === String(s["legatura_id"])) : null;
        if (f?.geometry) L.geoJSON(f, { pane: "tracking-stops", interactive: false, style: { color: css("var(--zona)"), weight: 2, dashArray: "4 6", fill: false } }).addTo(g);
      }
    }
    const lastStop = opririVizibile(rezultat, secunde).filter(coordTracking).at(-1);
    const position = reduce ? lastStop ?? start : pozitieTracking(tura, rezultat, secunde);
    if (position) tablet?.setLatLng([position.lat, position.lon]);
    const traveled: [number, number][] = points.filter((p) => p.secunde <= secunde).map((p) => [p.lat, p.lon]);
    if (position) traveled.push([position.lat, position.lon]);
    trail.setLatLngs(traveled);
  };
  return { update, remove: () => group.remove(), bounds: ll.length ? L.latLngBounds(ll) : null };
}
