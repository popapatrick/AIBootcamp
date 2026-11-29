import L from "leaflet";
import type { OverlayHandlers, OverlaySpec } from "@/lib/actiuni";
import { min1 } from "@/lib/actiuni";

const cssVar = (v: string) => v.replace(/var\((--[\w-]+)\)/g, (_, n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim());

/** Desenează stratul temporar al acțiunilor C5-C7; întoarce grupul și limitele pentru zoom. */
export function deseneazaOverlay(m: L.Map, spec: OverlaySpec, geo: any, h: OverlayHandlers) {
  if (!m.getPane("network-overlay")) m.createPane("network-overlay").style.zIndex = "640";
  const pane = "network-overlay";
  const g = L.layerGroup().addTo(m);
  const bounds = L.latLngBounds([]);
  const albastru = cssVar("var(--traseu)"), portocaliu = cssVar("var(--zona)"), ink = cssVar("var(--foreground)");
  if (spec.operator) {
    const o = spec.operator, c: L.LatLngExpression = [o.lat, o.lon];
    if (o.precizie_m != null) {
      const cerc = L.circle(c, { pane, radius: o.precizie_m, color: cssVar("var(--net-violet)"), weight: 1.5, fillOpacity: 0.06, interactive: false }).addTo(g);
      bounds.extend(cerc.getBounds());
    }
    L.marker(c, { pane, interactive: false, keyboard: false, icon: L.divIcon({
      className: "network-post-icon", iconSize: [24, 30], iconAnchor: [12, 30],
      html: '<span class="overlay-operator-pin">●</span>',
    }) }).bindTooltip(`operator (simulat) ±${min1(o.precizie_m)} m`, { permanent: true, direction: "top", offset: [0, -30], className: "network-tooltip" }).addTo(g);
    bounds.extend(c);
  }
  if (spec.clic) {
    L.circleMarker([spec.clic.lat, spec.clic.lon], { pane, radius: 7, color: ink, weight: 2, fillColor: portocaliu, fillOpacity: 0.9, interactive: false }).addTo(g);
    bounds.extend([spec.clic.lat, spec.clic.lon]);
  }
  if (spec.zona) {
    const c: L.LatLngExpression = [spec.zona.centru.lat, spec.zona.centru.lon];
    if (spec.zona.raza_m != null) {
      const cerc = L.circle(c, { pane, radius: spec.zona.raza_m, color: portocaliu, weight: 2, fill: false, interactive: false }).addTo(g);
      bounds.extend(cerc.getBounds());
    }
    L.tooltip({ permanent: true, direction: "top", className: "network-tooltip" }).setLatLng(c)
      .setContent(`${spec.zona.eticheta}${spec.zona.raza_m == null ? " · rază —" : ""}`).addTo(g);
  }
  const t = spec.traseu;
  if (t?.puncte.length) {
    const ll = t.puncte.map((p) => [p.lat, p.lon] as [number, number]);
    L.polyline(ll, { pane, color: albastru, weight: 2, interactive: false }).addTo(g);
    t.puncte.forEach((p, i) => {
      const mk = L.marker([p.lat, p.lon], { pane, draggable: t.editabil, keyboard: false, icon: L.divIcon({
        className: "", iconSize: [10, 10], iconAnchor: [5, 5], html: `<span class="overlay-punct block ${t.selectat === i ? "selectat" : ""}"></span>` }) }).addTo(g);
      mk.on("click", (e) => { L.DomEvent.stopPropagation(e); h.onPunct?.(i); });
      mk.on("dragend", () => { const x = mk.getLatLng(); h.onMutaPunct?.(i, { lat: x.lat, lon: x.lng }); });
      if (i === 0) mk.bindTooltip("Start", { permanent: true, direction: "left" });
      else if (i === t.puncte.length - 1) mk.bindTooltip("Final", { permanent: true, direction: "right" });
    });
    ll.forEach((x) => bounds.extend(x));
  }
  for (const o of spec.opriri ?? []) {
    L.circleMarker([o.lat, o.lon], { pane, radius: 6 + Math.min(16, o.durata_min * 1.2), color: albastru, weight: 1, fillColor: albastru, fillOpacity: 0.35, interactive: false })
      .bindTooltip(`${min1(o.durata_min)} min${o.stea ? " ★" : ""}`, { permanent: true, direction: "right" }).addTo(g);
  }
  if (spec.alegere) L.marker([spec.alegere.lat, spec.alegere.lon], { pane, interactive: false, icon: L.divIcon({ className: "", iconSize: [28, 28], iconAnchor: [14, 14], html: `<div class="overlay-stea">★</div>` }) }).addTo(g);
  for (const id of spec.pulse ?? []) {
    const f = Array.isArray(geo?.features) ? geo.features.find((x: any) => String(x?.properties?.element_id) === id) : null;
    if (!f) continue;
    const b = L.geoJSON(f).getBounds();
    if (b.isValid()) L.circleMarker(b.getCenter(), { pane, radius: 10, color: cssVar("var(--net-green)"), weight: 3, fill: false, interactive: false, className: "overlay-pulse" }).addTo(g);
  }
  return { g, bounds };
}
