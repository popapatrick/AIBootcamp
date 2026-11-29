import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { halouriVizibile, stilElement, zonaPrototip, type Colorare, type Proprietati } from "@/lib/network-style";
import { numar } from "@/lib/rapoarte";
import { bandaElement, tipLizibil, type Fundal, type Legenda } from "@/lib/gis";
import { NOTA_TREAPTA, predictieSlaba } from "@/lib/etichete";
import type { Loc, OverlayHandlers, OverlaySpec } from "@/lib/actiuni";
import { deseneazaOverlay } from "@/components/actiuni/overlay";
import { type ResultatHarta } from "@/lib/standardizare";
import { geometriePredictii, traseuHarta } from "@/lib/explicatii-harta";
import { deseneazaAlternative, deseneazaExplicatii, type VizualizareHarta } from "@/components/map-explicatii";
import { focusApi } from "@/lib/standardizare";
import { deseneazaTracking } from "@/components/tracking-map";
import type { TrackingHarta } from "@/lib/tracking";

delete (L.Icon.Default.prototype as L.Icon.Default & { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({ iconUrl: markerIcon, iconRetinaUrl: markerIcon2x, shadowUrl: markerShadow });

function esc(s: unknown) {
  const chars: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
  return String(s ?? "—").replace(/[&<>"]/g, (c) => chars[c] ?? c);
}
function cssVar(v: string) {
  return v.replace(/var\((--[\w-]+)\)/g, (_, name: string) =>
    getComputedStyle(document.documentElement).getPropertyValue(name).trim());
}
export function _popup(p: Proprietati, legenda: Legenda | null = null) {
  const banda = bandaElement(p, legenda);
  const slaba = predictieSlaba(p.predictie);
  return `<b>${esc(p.element_id)}</b> · ${esc(tipLizibil(p.tip_element))}<br/>Sursă: ${esc(p["eticheta_origine"])}<br/>${esc(banda.text)} · Scor: <b>${numar(p.scor)}</b>
    ${p["verificat_om"] === true ? '<br/><span class="human-check" aria-hidden="true">✓</span> Verificat de om' : ""}
    ${slaba ? `<br/><span class="semn-extractie semn-predictie-slaba">predicție slabă</span>${slaba.treapta != null ? ` <span title="${esc(NOTA_TREAPTA)}">treapta ${slaba.treapta}</span>` : ""}` : ""}`;
}

export default function ReteaMap({ data, selectedId, onSelect, focusIds = [], focusKey, colorare, selectedDate, scenarioKey, callCenter, focusDate, overlay, overlayHandlers, arataZona = true, touchedIds = [], eventKey, eventDate, legenda = null, fundal = "osm", fitAllKey = 0, onCoord, scaleContainer, rezultatHarta = null, vizualizare = null, tracking = null, trackingActive = false }: {
  data: any | null; selectedId?: string | null; onSelect?: (id: string) => void;
  focusIds?: string[]; focusKey?: number; colorare: Colorare; selectedDate: string;
  scenarioKey?: string; callCenter?: [number, number] | null; focusDate?: string | undefined;
  overlay?: OverlaySpec | null; overlayHandlers?: OverlayHandlers | undefined; onMapClick?: ((l: Loc) => void) | null;
  arataZona?: boolean;
  touchedIds?: string[]; eventKey?: number; eventDate?: string | null;
  legenda?: Legenda | null; fundal?: Fundal; fitAllKey?: number; onCoord?: (coord: [number, number] | null) => void;
  scaleContainer?: HTMLDivElement | null;
  rezultatHarta?: ResultatHarta | null;
  vizualizare?: VizualizareHarta | null;
  tracking?: TrackingHarta | null;
  trackingActive?: boolean;
}) {
  const coordRef = useRef(onCoord); coordRef.current = onCoord;
  const tiles = useRef<L.TileLayer | null>(null);
  const scaleRef = useRef<L.Control.Scale | null>(null);
  const dataRef = useRef(data); dataRef.current = data;
  const ovHandlers = useRef(overlayHandlers);
  ovHandlers.current = overlayHandlers;
  const overlayRef = useRef(overlay);
  overlayRef.current = overlay;
  const lastFit = useRef<number | undefined>(undefined);
  const cb = useRef(onSelect);
  cb.current = onSelect;
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const demontat = useRef(false);
  const viu = (m: L.Map) => !demontat.current && !!(m as L.Map & { _mapPane?: HTMLElement })._mapPane && !!m.getContainer()?.isConnected;
  const layer = useRef<L.GeoJSON | null>(null);
  const halos = useRef<L.LayerGroup | null>(null);
  const annotations = useRef<L.LayerGroup | null>(null);
  const persistentMarks = useRef<L.LayerGroup | null>(null);
  const previousStates = useRef<Map<string, string>>(new Map());
  const previousScenario = useRef(scenarioKey);
  const fitted = useRef(false);
  const pendingFocus = useRef<string[]>([]);
  const rezultatAplicat = useRef(0);
  const vizualizareAplicata = useRef(-1);
  const trackingDrawing = useRef<ReturnType<typeof deseneazaTracking> | null>(null);
  const trackingFit = useRef(-1);
  useEffect(() => { pendingFocus.current = focusIds; }, [focusIds, focusKey]);

  useEffect(() => {
    if (!el.current || map.current) return;
    demontat.current = false;
    const m = L.map(el.current, { center: [45.9, 24.9], zoom: 7, zoomControl: false });
    map.current = m;
    const zoom = L.control.zoom({ zoomInTitle: "Mărește harta", zoomOutTitle: "Micșorează harta" }).addTo(m);
    zoom.getContainer()?.querySelectorAll<HTMLAnchorElement>("a").forEach((button) => button.setAttribute("aria-label", button.title));
    m.createPane("network-zone").style.zIndex = "405";
    m.createPane("network-halos").style.zIndex = "410";
    m.getPane("network-halos")?.style.setProperty("pointer-events", "none");
    m.createPane("network-event").style.zIndex = "415";
    m.getPane("network-event")?.style.setProperty("pointer-events", "none");
    m.createPane("network-lines").style.zIndex = "420";
    m.createPane("network-nodes").style.zIndex = "430";
    m.createPane("network-labels").style.zIndex = "440";
    m.createPane("network-analysis").style.zIndex = "435";
    m.createPane("network-candidates").style.zIndex = "445";
    m.getPane("network-labels")?.style.setProperty("pointer-events", "none");
    const scale = L.control.scale({ imperial: false, position: "bottomleft" }).addTo(m);
    scaleRef.current = scale;
    scale.getContainer()?.classList.add("gis-scale");
    m.on("mousemove", (e: L.LeafletMouseEvent) => coordRef.current?.([e.latlng.lat, e.latlng.lng]));
    const leave = () => coordRef.current?.(null);
    el.current.addEventListener("mouseleave", leave);
    const container = el.current;
    const resize = new ResizeObserver(() => { if (viu(m)) m.invalidateSize(); });
    resize.observe(el.current);
    return () => {
      demontat.current = true;
      resize.disconnect(); container.removeEventListener("mouseleave", leave);
      m.stop(); m.off(); m.remove(); map.current = null;
    };
  }, []);

  useEffect(() => {
    const container = scaleRef.current?.getContainer();
    if (container && scaleContainer) scaleContainer.appendChild(container);
  }, [scaleContainer]);

  useEffect(() => {
    const m = map.current;
    if (!m || !viu(m)) return;
    tiles.current?.remove();
    el.current?.classList.toggle("gis-basemap-gray", fundal === "gri");
    tiles.current = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: "© OpenStreetMap contributors",
    }).addTo(m);
    return () => { tiles.current?.remove(); };
  }, [fundal]);
  useEffect(() => {
    const m = map.current;
    if (!m || !viu(m) || !fitAllKey || !Array.isArray(dataRef.current?.features)) return;
    const bounds = L.geoJSON(geometriePredictii(dataRef.current) as any).getBounds();
    if (bounds.isValid() && viu(m)) m.fitBounds(bounds, { padding: [30, 30], animate: false });
  }, [fitAllKey]);

  useEffect(() => {
    const m = map.current;
    if (!m || !viu(m)) return;
    let zoomAnimat = false;
    layer.current?.remove(); halos.current?.remove(); annotations.current?.remove(); persistentMarks.current?.remove();
    layer.current = null; halos.current = null; annotations.current = null;
    if (!data || !Array.isArray(data.features)) return;
    const haloGroup = L.layerGroup();
    halos.current = haloGroup;
    const labelGroup = L.layerGroup(); annotations.current = labelGroup;
    const permanentGroup = L.layerGroup().addTo(m); persistentMarks.current = permanentGroup;
    if (previousScenario.current !== scenarioKey) previousStates.current.clear();
    previousScenario.current = scenarioKey;
    const currentStates = new Map<string, string>();
    const label = (latlng: L.LatLng, text: string, className: string, offset = 12) => L.marker(latlng, {
      interactive: false, keyboard: false, pane: "network-labels", icon: L.divIcon({
        className: "network-post-icon", iconSize: [1, 1], iconAnchor: [-offset, 6],
        html: `<span class="${className}">${esc(text)}</span>`,
      }),
    }).addTo(labelGroup);
    if (callCenter) L.circle(callCenter, { radius: 100, pane: "network-halos", interactive: false,
      color: cssVar("var(--scenario-calls)"), weight: 1.5, fill: false, opacity: 0.8,
    }).addTo(permanentGroup);
    const symbols = L.geoJSON(geometriePredictii(data) as any, {
      pane: "network-lines",
      style: (feature) => {
        const p = feature?.properties ?? {};
        const point = feature?.geometry?.type === "Point";
        const s = stilElement(p, point, colorare, selectedDate, legenda);
        const selected = selectedId != null && String(p.element_id) === selectedId;
        if (point) return {
          color: cssVar(selected ? "var(--foreground)" : s.dashArray ? s.color : "var(--symbol-outline)"),
          radius: s.radius + (selected ? 5 : 0), weight: selected ? 4 : s.dashArray ? 2 : 1,
          fillColor: cssVar(s.color), fillOpacity: s.fillOpacity, opacity: s.opacity, dashArray: s.dashArray,
        };
        const predictedRoute = p.nivel !== "scos_din_uz" && traseuHarta(p.predictie?.traseu).length >= 2;
        return { color: cssVar(s.color), weight: selected ? 6 : predictedRoute ? Math.max(4, s.weight) : s.weight, opacity: s.opacity, dashArray: predictedRoute ? "7 7" : s.dashArray };
      },
      pointToLayer: (f, latlng) => {
        const p = f.properties ?? {};
        const s = stilElement(p, true, colorare, selectedDate, legenda);
        const selected = selectedId != null && String(p.element_id) === selectedId;
        if (p["verificat_om"] === true) L.marker(latlng, { interactive: false, keyboard: false, pane: "network-labels", icon: L.divIcon({
          className: "network-verified-icon", iconSize: [18, 18], iconAnchor: [-s.radius + 2, s.radius + 14], html: '<span class="human-check">✓</span>',
        }) }).addTo(permanentGroup);

        if (s.haloVisible) {
          if (s.shape === "square") {
            const size = (s.radius + 3 + (selected ? 5 : 0)) * 2;
            L.marker(latlng, { interactive: false, keyboard: false, pane: "network-halos", icon: L.divIcon({
              className: "network-post-icon", iconSize: [size, size], iconAnchor: [size / 2, size / 2],
              html: `<span class="network-post-halo ${s.haloDashArray ? "predicted" : ""}" style="--halo-color:${esc(s.halo)}"></span>`,
            }) }).addTo(haloGroup);
          } else L.circleMarker(latlng, {
            pane: "network-halos", interactive: false, radius: s.radius + 2 + (selected ? 5 : 0),
            color: cssVar(s.halo), weight: 3, fill: false, opacity: 0.55, dashArray: s.haloDashArray,
          }).addTo(haloGroup);
        }
        if (s.shape === "square") {
          const size = (s.radius + (selected ? 5 : 0)) * 2;
          return L.marker(latlng, { pane: "network-nodes", icon: L.divIcon({
            className: "network-post-icon", iconSize: [size, size], iconAnchor: [size / 2, size / 2],
            html: `<span class="network-post-symbol ${selected ? "selected" : ""} ${p.nivel === "predictie" && p.confirmat_de !== "om" ? "predicted" : ""} ${s.dashArray ? "dotted" : ""} ${p.nivel === "scos_din_uz" ? "retired" : ""}" style="--symbol-color:${esc(s.color)};--symbol-opacity:${s.opacity}"></span>`,
          }) });
        }
        return L.circleMarker(latlng, {
          pane: "network-nodes", radius: s.radius + (selected ? 5 : 0),
          color: cssVar(selected ? "var(--foreground)" : s.dashArray ? s.color : "var(--symbol-outline)"),
          weight: selected ? 4 : s.dashArray ? 2 : 1, fillColor: cssVar(s.color),
          fillOpacity: s.fillOpacity, opacity: s.opacity, dashArray: s.dashArray,
        });
      },
      onEachFeature: (f, l) => {
        const p = f.properties ?? {};
        const id = String(p.element_id ?? p.id ?? "");
        currentStates.set(id, String(p.nivel));
        if (f.geometry?.type !== "Point") {
          const s = stilElement(p, false, colorare, selectedDate, legenda);
          const selected = selectedId != null && String(p.element_id) === selectedId;
          if (s.haloVisible) L.geoJSON(f, { pane: "network-halos", interactive: false,
            style: { color: cssVar(s.halo), weight: selected ? 12 : 8, opacity: 0.4, dashArray: s.haloDashArray },
          }).addTo(haloGroup);
          if (p["verificat_om"] === true && l instanceof L.Polyline) {
            const points = l.getLatLngs().flat(Infinity) as L.LatLng[];
            const midpoint = points.at(Math.floor(points.length / 2));
            if (midpoint) L.marker(midpoint, { interactive: false, keyboard: false, pane: "network-labels", icon: L.divIcon({ className: "network-verified-icon", iconSize: [18, 18], iconAnchor: [-4, 14], html: '<span class="human-check">✓</span>' }) }).addTo(permanentGroup);
          }
        }
        l.bindTooltip(_popup(p, legenda), { className: "network-tooltip", sticky: true });
        l.on("click", (e: L.LeafletMouseEvent) => {
          const id = p.element_id ?? p.id; if (id != null) cb.current?.(String(id));
        });
      },
    }).addTo(m);
    layer.current = symbols;
    symbols.eachLayer((l) => {
      const p = (l as L.Layer & { feature?: { properties?: Proprietati } }).feature?.properties;
      const element = (l as L.Path | L.Marker).getElement?.();
      if (!element || p?.element_id == null) return;
      element.setAttribute("role", "button");
      element.setAttribute("tabindex", "0");
      element.setAttribute("aria-label", `Element ${p.element_id}`);
      if (previousStates.current.get(String(p.element_id ?? p.id)) === "predictie" && p.nivel === "in_model") element.classList.add("network-transition-pulse");
      element.addEventListener("keydown", (event) => {
        if (["Enter", " "].includes((event as KeyboardEvent).key)) { event.preventDefault(); cb.current?.(String(p.element_id)); }
      });
    });
    previousStates.current = currentStates;
    const updateHalos = () => {
      if (!viu(m)) return;
      if (halouriVizibile(m.getZoom())) haloGroup.addTo(m);
      else haloGroup.remove();
      if (halouriVizibile(m.getZoom())) labelGroup.addTo(m);
      else labelGroup.remove();
    };
    updateHalos();
    m.on("zoomend", updateHalos);
    if (pendingFocus.current.length && (!focusDate || focusDate === selectedDate)) {
      const features = geometriePredictii(data).features.filter((f: any) => pendingFocus.current.includes(String(f?.properties?.element_id)));
      if (features.length) {
        const bounds = L.geoJSON(features).getBounds();
        for (const p of overlayRef.current?.traseu?.puncte ?? []) bounds.extend([p.lat, p.lon]);
        if (bounds.isValid() && viu(m)) {
          const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          if (animate && !overlayRef.current?.traseu) { zoomAnimat = true; m.flyToBounds(bounds, { padding: [45, 45], maxZoom: 18, duration: 0.6 }); }
          else m.fitBounds(bounds, { padding: [45, 45], maxZoom: 18, animate: false });
          if (viu(m) && !overlayRef.current?.traseu?.puncte.length && m.getZoom() < 15) m.setZoom(15, { animate: false });
          pendingFocus.current = []; fitted.current = true;
        }
      }
    }
    if (!fitted.current) {
      const bounds = symbols.getBounds();
      if (bounds.isValid() && viu(m)) { m.fitBounds(bounds, { padding: [30, 30], animate: false }); fitted.current = true; }
    }
    return () => { m.off("zoomend", updateHalos); if (zoomAnimat && viu(m)) m.stop(); };
  }, [data, selectedId, focusKey, colorare, selectedDate, scenarioKey, callCenter, focusDate, legenda]);

  useEffect(() => {
    const m = map.current;
    const feature = data?.features?.find((f: any) => String(f?.properties?.element_id ?? f?.properties?.id) === selectedId);
    if (!m || !viu(m) || !feature || selectedId == null) return;
    const group = deseneazaAlternative(m, feature, legenda);
    return () => { group.remove(); };
  }, [selectedId, data, legenda]);

  useEffect(() => {
    const m = map.current;
    if (!m || !viu(m) || !vizualizare || vizualizare.data !== selectedDate || !Array.isArray(data?.features)) return;
    const drawings = deseneazaExplicatii(m, vizualizare.rezultat, data, legenda, (id) => cb.current?.(id));
    const focus = vizualizare.focus ? focusApi(vizualizare.rezultat["focus"]) : null;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fly = focus && vizualizareAplicata.current !== vizualizare.key;
    let cancelled = false;
    let zoomAnimat = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = () => { if (!cancelled && viu(m)) drawings.group.addTo(m); };
    if (fly && viu(m)) {
      vizualizareAplicata.current = vizualizare.key;
      m.stop(); m.invalidateSize({ animate: false });
      if (focus.bbox) {
        const [w, s, e, n] = focus.bbox;
        if (reduce) m.fitBounds([[s, w], [n, e]], { padding: [45, 45], maxZoom: focus.zoom, animate: false });
        else { zoomAnimat = true; m.flyToBounds([[s, w], [n, e]], { padding: [45, 45], maxZoom: focus.zoom, duration: 1.2 }); }
      } else if (focus.lat != null && focus.lon != null) {
        if (reduce) m.setView([focus.lat, focus.lon], focus.zoom ?? m.getZoom(), { animate: false });
        else { zoomAnimat = true; m.flyTo([focus.lat, focus.lon], focus.zoom ?? m.getZoom(), { duration: 1.2 }); }
      }
      if (reduce) show(); else { m.once("moveend", show); timer = setTimeout(show, 1300); }
    } else show();
    return () => { cancelled = true; if (timer != null) clearTimeout(timer); m.off("moveend", show); drawings.remove(); if (zoomAnimat && viu(m)) m.stop(); };
  }, [vizualizare, data, selectedDate, legenda]);

  useEffect(() => {
    const m = map.current;
    if (!m || !viu(m) || !Array.isArray(data?.features) || eventDate !== selectedDate || !touchedIds.length) return;
    const ids = new Set(touchedIds);
    const features = geometriePredictii(data).features.filter((f: any) => ids.has(String(f?.properties?.element_id ?? f?.properties?.id)) || ids.has(String(f?.properties?.id)));
    const marks = L.geoJSON(features, {
      pane: "network-event", interactive: false,
      style: { color: cssVar("var(--zona)"), weight: 8, opacity: 0.95, fill: false, className: "event-map-pulse" },
      pointToLayer: (f, latlng) => {
        const s = stilElement(f.properties ?? {}, true, colorare, selectedDate, legenda);
        if (s.shape === "square") {
          const size = (s.radius + 3) * 2;
          return L.marker(latlng, { pane: "network-event", interactive: false, keyboard: false, icon: L.divIcon({
            className: "network-post-icon", iconSize: [size, size], iconAnchor: [size / 2, size / 2], html: '<span class="event-post-outline event-map-pulse"></span>',
          }) });
        }
        return L.circleMarker(latlng, { pane: "network-event", interactive: false, radius: s.radius + 3,
          color: cssVar("var(--zona)"), weight: 3, opacity: 0.95, fill: false, className: "event-map-pulse" });
      },
    }).addTo(m);
    // Leaflet applies the GeoJSON style to points too; retain the 3px point contour.
    marks.eachLayer((mark) => {
      if (mark instanceof L.CircleMarker) mark.setStyle({ weight: 3 });
    });
    return () => { marks.remove(); };
  }, [data, touchedIds, eventKey, eventDate, selectedDate, colorare, legenda]);

  useEffect(() => {
    const m = map.current;
    const zona = zonaPrototip(data);
    if (!m || !viu(m) || !arataZona || !zona) return;
    const cerc = L.circle([zona.centru.lat, zona.centru.lon], {
      pane: "network-zone", radius: zona.raza_m, color: cssVar("var(--prototype-zone)"), weight: 1, dashArray: "4 6", fill: false,
    }).bindTooltip("Zona prototipului", { permanent: true, direction: "bottom", className: "network-tooltip" }).addTo(m);
    return () => { cerc.remove(); };
  }, [data, arataZona]);

  useEffect(() => {
    const m = map.current;
    if (!m || !viu(m) || !rezultatHarta || rezultatHarta.data !== selectedDate || !Array.isArray(data?.features)) return;
    m.invalidateSize({ animate: false });
    const result = rezultatHarta;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const focus = result.focus;
    let cancelled = false;
    let zoomAnimat = false;
    if (rezultatAplicat.current !== result.key && viu(m)) {
      rezultatAplicat.current = result.key;
      if (focus?.bbox) {
        const [west, south, east, north] = focus.bbox;
        const bounds = L.latLngBounds([south, west], [north, east]);
        if (reduce) m.fitBounds(bounds, { padding: [45, 45], maxZoom: focus.zoom, animate: false });
        else { zoomAnimat = true; m.flyToBounds(bounds, { padding: [45, 45], maxZoom: focus.zoom, duration: 1.2 }); }
      } else if (focus?.lat != null && focus.lon != null) {
        if (reduce) m.setView([focus.lat, focus.lon], focus.zoom ?? m.getZoom(), { animate: false });
        else { zoomAnimat = true; m.flyTo([focus.lat, focus.lon], focus.zoom ?? m.getZoom(), { duration: 1.2 }); }
      }
    }
    const ids = new Set(result.ids);
    const features = data.features.filter((f: any) => ids.has(String(f?.properties?.element_id ?? f?.properties?.id)));
    const group = L.geoJSON(features, { pane: "network-event", interactive: false,
      style: { color: cssVar("var(--zona)"), weight: 8, opacity: 0.95, fill: false, className: "result-map-pulse" },
      pointToLayer: (f, latlng) => L.circleMarker(latlng, { pane: "network-event", interactive: false, radius: stilElement(f.properties ?? {}, true, colorare, selectedDate, legenda).radius + 3, color: cssVar("var(--zona)"), weight: 3, fill: false, className: "result-map-pulse" }),
    }).addTo(m);
    group.eachLayer((l) => { if (l instanceof L.CircleMarker) l.setStyle({ weight: 3 }); });
    const popups: L.Popup[] = [];
    const showPopups = () => {
      if (cancelled || !viu(m)) return;
      for (const item of result.popups.slice(0, 3)) {
        const feature = data.features.find((f: any) => String(f?.properties?.element_id ?? f?.properties?.id) === item.id);
        if (!feature?.geometry) continue;
        const bounds = L.geoJSON(feature).getBounds();
        if (!bounds.isValid()) continue;
        const band = bandaElement({ banda: item.banda }, legenda);
        const text = item.tip != null ? `${tipLizibil(item.tip)}, ${item.text}, acuratețe ${numar(item.scor)} (${band.text})` : `${item.text} · Scor ${numar(item.scor)} · ${band.text}`;
        popups.push(L.popup({ autoClose: false, closeOnClick: false, autoPan: false, className: "network-result-popup" }).setLatLng(bounds.getCenter()).setContent(esc(text)).addTo(m));
      }
    };
    const delay = setTimeout(() => { if (cancelled || !viu(m)) return; group.addTo(m); showPopups(); }, reduce ? 0 : 1200);
    if (!reduce) group.remove();
    const close = () => { clearTimeout(delay); popups.forEach((p) => p.remove()); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    const expiry = setTimeout(close, reduce ? 12000 : 13200);
    m.on("click", close); window.addEventListener("keydown", key);
    return () => { cancelled = true; group.remove(); close(); clearTimeout(expiry); m.off("click", close); window.removeEventListener("keydown", key); if (zoomAnimat && viu(m)) m.stop(); };
  }, [rezultatHarta, data, selectedDate, legenda, colorare]);

  useEffect(() => {
    const m = map.current;
    if (!overlay?.fitKey) lastFit.current = undefined;
    if (!m || !viu(m) || !overlay) return;
    const { g, bounds } = deseneazaOverlay(m, overlay, data, {
      onPunct: (i) => ovHandlers.current?.onPunct?.(i), onMutaPunct: (i, l) => ovHandlers.current?.onMutaPunct?.(i, l),
    });
    if (overlay.fitKey && overlay.fitKey !== lastFit.current && bounds.isValid() && viu(m)) {
      lastFit.current = overlay.fitKey;
      m.fitBounds(bounds, { padding: [60, 60], maxZoom: 18, animate: false });
    }
    return () => { g.remove(); };
  }, [overlay, data]);

  useEffect(() => {
    const m = map.current;
    if (!m || !viu(m) || !tracking) return;
    const drawing = deseneazaTracking(m, tracking.tura, tracking.rezultat, data ?? {}, legenda);
    trackingDrawing.current = drawing; drawing.update(tracking.secunde);
    return () => { drawing.remove(); if (trackingDrawing.current === drawing) trackingDrawing.current = null; };
  }, [tracking?.tura, tracking?.rezultat, tracking?.key, data, legenda]);
  useEffect(() => {
    if (!trackingActive) { trackingFit.current = -1; return; }
    const m = map.current, key = tracking?.key ?? -2;
    if (!m || !viu(m) || trackingFit.current === key) return;
    const frame = () => {
      if (!viu(m)) return;
      m.invalidateSize({ animate: false });
      const focus = focusApi(tracking?.tura["focus"]);
      if (focus?.bbox) {
        const [w, s, e, n] = focus.bbox;
        m.fitBounds([[s, w], [n, e]], { padding: [30, 30], maxZoom: focus.zoom, animate: false });
      } else if (focus?.lat != null && focus.lon != null) {
        m.setView([focus.lat, focus.lon], focus.zoom ?? m.getZoom(), { animate: false });
      } else {
        const bounds = trackingDrawing.current?.bounds ?? (Array.isArray(data?.features) ? L.geoJSON(geometriePredictii(data) as any).getBounds() : null);
        if (!bounds?.isValid()) return;
        m.fitBounds(bounds, { padding: [30, 30], animate: false });
      }
      trackingFit.current = key; fitted.current = true;
    };
    // Leaflet stop() can schedule a snapped zoom which supersedes an immediate fit.
    // Observe only a currently running snapped zoom, never subsequent user zooms.
    m.stop(); frame();
    const pending = requestAnimationFrame(() => {
      if (!viu(m)) return;
      if (m.getContainer().querySelector(".leaflet-zoom-anim")) m.once("zoomend", frame);
      else frame();
    });
    return () => { cancelAnimationFrame(pending); m.off("zoomend", frame); };
  }, [trackingActive, tracking?.key, tracking?.tura, data]);
  useEffect(() => { if (tracking) trackingDrawing.current?.update(tracking.secunde); }, [tracking?.secunde]);

  return <div ref={el} role="region" tabIndex={0} aria-label="Harta rețelei JT" className="h-full w-full" />;
}
