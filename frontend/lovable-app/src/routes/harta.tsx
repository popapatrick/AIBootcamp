import { createFileRoute, ClientOnly, Link } from "@tanstack/react-router";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { API_KEY, aplicaApiDinUrl, elementLaData, getApiBase } from "@/lib/retea";

import Identificare from "@/components/Identificare";
import GisStraturi from "@/components/GisStraturi";
import { STRATURI_INITIALE, cautaElement, citesteLegenda, marcheazaVerificat, reteaVizibila, type Fundal, type Legenda, type Straturi } from "@/lib/gis";
import Raport, { EchipeBara } from "@/components/Raport";
import { Button } from "@/components/ui/button";
import { elementeAtinse, numePas, obiect, type Obiect } from "@/lib/rapoarte";
import Verificare from "@/components/Verificare";
import Schimbari from "@/components/Schimbari";
import TimelineOrizontal from "@/components/TimelineOrizontal";
import FisaEveniment from "@/components/FisaEveniment";
import type { VizualizareHarta } from "@/components/map-explicatii";
import EvenimentDeCe from "@/components/EvenimentDeCe";
import { X, House, Scan, Search } from "lucide-react";
import { CacheInstantanee, dataEveniment, indiceEveniment, intrariEvenimente, programeazaEveniment } from "@/lib/timeline";
import { corpDecizie, mesajEroareDecizie, poateDecide, type Decizie } from "@/lib/decizii";
import { azi, scrierePermisa, urlEvenimente, urlRetea, type Eveniment, type Scenariu } from "@/lib/scenarii";
import { semnExtractie } from "@/lib/etichete";
import EchipaPanel from "@/components/EchipaPanel";
import StandardizarePanel from "@/components/StandardizarePanel";
import { focusApi, gasesteEveniment, textApi, type Echipa, type ResultatHarta } from "@/lib/standardizare";
import { searchHarta } from "@/lib/navigation";
import { useTracking } from "@/hooks/use-tracking";
import TrackingPanel from "@/components/TrackingPanel";
import TrackingRezultat from "@/components/TrackingRezultat";
import StergereElement from "@/components/StergereElement";
import { toast } from "sonner";
const ReteaMap = lazy(() => import("@/components/ReteaMap"));

export const Route = createFileRoute("/harta")({
  validateSearch: searchHarta,
  head: () => ({
    meta: [
      { title: "Model rețea JT care se actualizează singur" },
      { name: "description", content: "Hartă demonstrativă a rețelei de joasă tensiune, cu scoruri de încredere și predicții." },
      { property: "og:title", content: "Model rețea JT care se actualizează singur" },
      { property: "og:description", content: "Hartă demonstrativă a rețelei JT cu scoruri și predicții." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Harta,
});

function Harta() {
  const search = Route.useSearch();
  const [echipa, setEchipa] = useState<Echipa | null>(null);
  const [standard, setStandard] = useState<{ rezultat: Obiect; text: unknown; animat: boolean } | null>(null);
  const [rezultatHarta, setRezultatHarta] = useState<ResultatHarta | null>(null);
  const [vizualizare, setVizualizare] = useState<VizualizareHarta | null>(null);
  const [fisa, setFisa] = useState<Obiect | null>(null);
  const textRaportLiber = useRef("");
  const eventPresentationKey = useRef(0);
  const inchideFisa = useCallback(() => { setFisa(null); setVizualizare(null); }, []);
  const presentationKey = useRef(0);
  const exempluRef = useRef(search.exemplu);
  const [momentExemplu, setMomentExemplu] = useState<string | null>(null);
  const evenimenteRef = useRef<Eveniment[]>([]);
  const presentationTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const inchideEchipa = useCallback(() => setEchipa(null), []);
  const inchideStandard = useCallback(() => setStandard(null), []);
  const arataExemplu = useRef<(e: Obiect, date: string) => void>(() => {});
  const [apiBase, setApiBase] = useState("");
  const [draft, setDraft] = useState("");
  const [data, setData] = useState(azi);
  const dataCurenta = useRef(data);
  dataCurenta.current = data;
  const [geo, setGeo] = useState<any | null>(null);
  const scenariu: Scenariu = "normal";
  const scenaCurenta = useRef(scenariu);
  scenaCurenta.current = scenariu;
  const [scenaGeo, setScenaGeo] = useState<Scenariu>("normal");
  const [scenarioLoad, setScenarioLoad] = useState(false);
  const poateScrie = scrierePermisa(scenariu) && !scenarioLoad;
  const scenarioRequest = useRef(0);
  const switching = useRef(false);
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [decisionFeedback, setDecisionFeedback] = useState<{id: string; message: string; detail?: string | undefined; result?: Obiect; error?: boolean} | null>(null);
  const [geoDate, setGeoDate] = useState<string | null>(null);
  const networkRequest = useRef<AbortController | null>(null);
  const [straturi, setStraturi] = useState<Straturi>(STRATURI_INITIALE);
  const [fundal, setFundal] = useState<Fundal>("osm");
  const [legenda, setLegenda] = useState<Legenda | null>(null);
  const [legendaLoad, setLegendaLoad] = useState(false);
  const [cautare, setCautare] = useState("");
  const [cautareMesaj, setCautareMesaj] = useState<string | null>(null);
  const [fitAllKey, setFitAllKey] = useState(0);
  const [coord, setCoord] = useState<[number, number] | null>(null);
  const [scaleContainer, setScaleContainer] = useState<HTMLDivElement | null>(null);
  const [sursaRaport, setSursaRaport] = useState("mentenanta");
  const [verificareBusy, setVerificareBusy] = useState(false);
  const [verificareEroare, setVerificareEroare] = useState<{ id: string; mesaj: string } | null>(null);
  const [ultimaActualizare, setUltimaActualizare] = useState<string | null>(null);
  const [mod, setMod] = useState<string | null>(null);
  const [extractieCod, setExtractieCod] = useState<unknown>(null);
  const [eroare, setEroare] = useState<string | null>(null);
  const [incarcare, setIncarcare] = useState(false);
  const [setari, setSetari] = useState(false);
  const [evenimente, setEvenimente] = useState<Eveniment[]>([]);
  const [tab, setTab] = useState<"dece" | "eveniment" | "ev">("ev");
  const [evenimentActiv, setEvenimentActiv] = useState<Eveniment | null>(null);
  const activRef = useRef<Eveniment | null>(null);
  const [selectieEveniment, setSelectieEveniment] = useState({ index: -1, key: 0 });
  const [evenimentDetalii, setEvenimentDetalii] = useState<Eveniment | null>(null);
  const [eventPulse, setEventPulse] = useState(0);
  const debounceEvent = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cache = useRef(new CacheInstantanee());
  const cacheBase = useRef("");
  const initialScenario = useRef(true);
  const [selId, setSelId] = useState<string | null>(null);
  const [elem, setElem] = useState<any | null>(null);
  const [elemLoad, setElemLoad] = useState(false);
  const [elemErr, setElemErr] = useState<string | null>(null);
  const elementRequest = useRef(0);
  const geoRef = useRef(geo); geoRef.current = geo;
  const selectedRef = useRef(selId); selectedRef.current = selId;
  const alege = useCallback(async (id: string) => {
    const request = ++elementRequest.current;
    setSelId(id); setTab("dece"); setElem(null); setElemLoad(true); setElemErr(null);
    try {
      const feature = geoRef.current?.features?.find((f: any) => String(f?.properties?.element_id ?? f?.properties?.id) === id || String(f?.properties?.id) === id);
      const endpointId = feature?.properties?.id ?? id;
      const r = await fetch(`${getApiBase()}/element/${encodeURIComponent(endpointId)}`);
      if (!r.ok) throw new Error();
      const detalii = await r.json();
      if (request === elementRequest.current) setElem(detalii);
    } catch { if (request === elementRequest.current) { setElem(null); setElemErr("API indisponibil, setează API_BASE"); } }
    finally { if (request === elementRequest.current) setElemLoad(false); }
  }, []);
  const elemLaData = useMemo(() => elementLaData(geo, selId, elem), [geo, selId, elem]);
  const geoVizibil = useMemo(() => reteaVizibila(geo, straturi), [geo, straturi]);
  useEffect(() => {
    const controller = new AbortController();
    setLegenda(null);
    if (!apiBase) return;
    setLegendaLoad(true);
    void fetch(`${apiBase}/legenda`, { signal: controller.signal }).then(async (r) => {
      if (!r.ok) throw new Error();
      const result = citesteLegenda(await r.json());
      if (!controller.signal.aborted) setLegenda(result);
    }).catch(() => { if (!controller.signal.aborted) setLegenda(null); }).finally(() => { if (!controller.signal.aborted) setLegendaLoad(false); });
    return () => controller.abort();
  }, [apiBase]);
  const inchideIdentificare = useCallback(() => { setTab("ev"); setSelId(null); elementRequest.current++; setElemLoad(false); }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !(e.target instanceof Element && e.target.closest('[role="dialog"]'))) { setSetari(false); setTab("ev"); setEchipa(null); setStandard(null); setRezultatHarta(null); setFisa(null); setVizualizare(null); eventPresentationKey.current++; presentationKey.current++; presentationTimers.current.forEach(clearTimeout); } };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, []);

  useEffect(() => {
    aplicaApiDinUrl(true);
    const b = getApiBase();
    setApiBase(b); setDraft(b);
  }, []);

  const incarca = useCallback(async (targetDate = dataCurenta.current, scene = scenaCurenta.current, force = false) => {
    networkRequest.current?.abort();
    if (!apiBase) { setEroare("API indisponibil, setează API_BASE"); setGeo(null); setMod(null); setUltimaActualizare(null); setIncarcare(false); return null; }
    if (cacheBase.current !== apiBase) { cache.current.clear(); cacheBase.current = apiBase; }
    const retained = force ? undefined : cache.current.get(scene, targetDate);
    if (retained) {
      setGeo(retained); geoRef.current = retained; setGeoDate(targetDate); setScenaGeo(scene);
      setUltimaActualizare(typeof retained.ultima_actualizare === "string" ? retained.ultima_actualizare : null);
      setEroare(null); setIncarcare(false); return retained;
    }
    const controller = new AbortController();
    networkRequest.current = controller;
    setIncarcare(true); setEroare(null);
    try {
      const h = await fetch(`${apiBase}/health`, { signal: controller.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (controller.signal.aborted) return;
      const m = h?.mod;
      setMod(m == null ? null : typeof m === "object" ? Object.entries(m).map(([k, v]) => `${k}=${v}`).join(", ") : String(m));
      setExtractieCod(h?.extractie_cod ?? null);
      setUltimaActualizare(typeof h?.ultima_actualizare === "string" ? h.ultima_actualizare : null);
      const r = await fetch(urlRetea(apiBase, targetDate, scene), { signal: controller.signal });
      if (!r.ok) throw new Error();
      const snapshot = await r.json();
      if (controller.signal.aborted) return;
      cache.current.set(scene, targetDate, snapshot);
      setGeo(snapshot); geoRef.current = snapshot; setGeoDate(targetDate); setScenaGeo(scene);
      setUltimaActualizare(typeof snapshot?.ultima_actualizare === "string" ? snapshot.ultima_actualizare : null);
      return snapshot;
    } catch {
      if (controller.signal.aborted) return;
      setGeo(null); setUltimaActualizare(null);
      setEroare("API indisponibil, setează API_BASE");
    } finally { if (networkRequest.current === controller) { setIncarcare(false); } }
  }, [apiBase]);

  const eventsRequest = useRef(0);
  const incarcaEv = useCallback(async (selectie: "prima" | "ultima" | "pastreaza", scene = scenaCurenta.current, eventId?: unknown) => {
    const request = ++eventsRequest.current;
    const base = getApiBase();
    if (!base) { setEvenimente([]); setEvenimentActiv(null); activRef.current = null; return azi(); }
    const response = await fetch(urlEvenimente(base, scene)).catch(() => null);
    if (request !== eventsRequest.current) return;
    const arr = intrariEvenimente(response?.ok ? await response.json().catch(() => []) : []);
    if (request !== eventsRequest.current) return;
    setEvenimente(arr); evenimenteRef.current = arr;
    const demo = exempluRef.current;
    const index = demo && selectie === "ultima" && eventId == null ? gasesteEveniment(demo, arr) : indiceEveniment(arr, selectie, activRef.current);
    const event = arr[index] ?? null;
    activRef.current = event; setEvenimentActiv(event); setEventPulse((k) => k + 1);
    if (event && selectie !== "pastreaza" && eventId == null) { setFisa(event); setVizualizare({ rezultat: event, data: dataEveniment(event) ?? dataCurenta.current, key: ++eventPresentationKey.current, focus: !demo }); }
    setSelectieEveniment((s) => ({ index, key: s.key + 1 }));
    const date = demo && eventId == null && typeof demo["data_moment"] === "string" ? demo["data_moment"] : dataEveniment(event) ?? (arr.length ? dataCurenta.current : azi());
    if (selectie !== "pastreaza") { dataCurenta.current = date; setData(date); }
    return date;
  }, []);
  useEffect(() => {
    if (!apiBase) return;
    const request = ++scenarioRequest.current;
    switching.current = true; setScenarioLoad(true);
    if (debounceEvent.current) clearTimeout(debounceEvent.current);
    networkRequest.current?.abort();
    void (async () => {
      const first = await incarcaEv("ultima", scenariu);
      if (apiBase) initialScenario.current = false;
      if (request !== scenarioRequest.current || first == null || scenaCurenta.current !== scenariu) return;
      const snapshot = await incarca(first, scenariu);
      if (request !== scenarioRequest.current) return;
      if (snapshot && exempluRef.current) { setMomentExemplu(first); arataExemplu.current(exempluRef.current, first); exempluRef.current = undefined; }
      if (request === scenarioRequest.current) { switching.current = false; setScenarioLoad(false); }
    })();
    return () => { scenarioRequest.current++; };
  }, [apiBase, scenariu, incarca, incarcaEv]);
  useEffect(() => () => {
    if (debounceEvent.current) clearTimeout(debounceEvent.current);
    debounceEvent.current = null;
    networkRequest.current?.abort();
    presentationTimers.current.forEach(clearTimeout); presentationTimers.current = []; presentationKey.current++;
  }, []);
  const [ecran, setEcran] = useState<"harta" | "raport" | "tracking">("harta");
  const [focusIds, setFocusIds] = useState<string[]>([]);
  const [focusKey, setFocusKey] = useState(0);
  const [focusDate, setFocusDate] = useState<string | undefined>(undefined);
  const veziPeHarta = async (id: string) => {
    setEcran("harta");
    setFocusDate(dataCurenta.current);
    setFocusIds([id]); setFocusKey((k) => k + 1);
    alege(id);
  };

  const raportProcesat = async (rezultat: Obiect, reportDate: string) => {
    if (!scrierePermisa(scenaCurenta.current)) return;
    const key = ++presentationKey.current;
    presentationTimers.current.forEach(clearTimeout); presentationTimers.current = [];
    setVizualizare(null); setFisa(null); setMomentExemplu(null);
    if (debounceEvent.current) clearTimeout(debounceEvent.current);
    networkRequest.current?.abort();
    cache.current.clear("normal");
    let targetDate = reportDate || dataCurenta.current || azi();
    setFocusDate(targetDate);
    if (typeof rezultat.ultima_actualizare === "string") setUltimaActualizare(rezultat.ultima_actualizare);
    const ids = elementeAtinse(rezultat);
    const previousIds = new Set((Array.isArray(geo?.features) ? geo.features : []).map((f: any) => String(f?.properties?.element_id)));
    setFocusIds([]);
    const latestDate = await incarcaEv("ultima", "normal", rezultat.event_id);
    targetDate = latestDate ?? targetDate;
    dataCurenta.current = targetDate; setData(targetDate); setFocusDate(targetDate);
    const snapshot = await incarca(targetDate, "normal");
    const absent = Array.isArray(rezultat.pasi) && rezultat.pasi.some((p: Obiect) =>
      p && numePas(p) === "potrivire" && obiect(p.rezultat).status === "absent_din_model");
    const predicted = Array.isArray(rezultat.modificari) && rezultat.modificari.some((p: Obiect) => p?.nivel === "predictie")
      || Array.isArray(rezultat.schimbari) && rezultat.schimbari.some((p: Obiect) => p?.ce === "predictie");
    if ((absent || predicted) && Array.isArray(snapshot?.features)) {
      for (const f of snapshot.features) {
        if (f?.properties?.nivel === "predictie" && f.properties.element_id != null && !previousIds.has(String(f.properties.element_id))) ids.push(String(f.properties.element_id));
      }
    }
    const show = () => {
      if (key !== presentationKey.current) return;
      setFisa({ ...rezultat, data: targetDate, text_original: rezultat["text_original"] ?? textRaportLiber.current });
      setVizualizare({ rezultat, data: targetDate, key: ++eventPresentationKey.current, focus: true });
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) show();
    else presentationTimers.current.push(setTimeout(show, 2400));
    return snapshot;
  };

  const decide = async (decizie: Decizie, motiv: string) => {
    const selected = selectedRef.current;
    if (!selected || switching.current || !poateDecide(elemLaData, scenaCurenta.current) || decisionBusy) return;
    const id = String(elemLaData?.id);
    if (debounceEvent.current) clearTimeout(debounceEvent.current);
    setDecisionBusy(true); setDecisionFeedback(null);
    let refresh = false;
    try {
      const response = await fetch(`${getApiBase()}/predictii/${encodeURIComponent(id)}/decizie`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpDecizie(decizie, motiv, dataCurenta.current || null)),
      });
      const result = obiect(await response.json().catch(() => ({})));
      refresh = response.ok || response.status === 409;
      if (response.ok) setDecisionFeedback({ id: selected, message: `Decizie înregistrată: ${decizie === "accepta" ? "acceptată" : "respinsă"}`, result });
      else setDecisionFeedback({ id: selected, message: mesajEroareDecizie(response.status), detail: typeof result["detail"] === "string" ? result["detail"] : undefined, error: true });
    } catch { setDecisionFeedback({ id: selected, message: mesajEroareDecizie(0), error: true }); }
    finally {
      if (refresh) {
        cache.current.clear("normal");
        await Promise.all([incarca(dataCurenta.current), incarcaEv("pastreaza")]);
        if (selectedRef.current === selected) await alege(selected);
      }
      setDecisionBusy(false);
    }
  };

  const activeEvent = useCallback((e: Eveniment | null) => {
    const previous = activRef.current;
    if (!e || switching.current) return;
    presentationKey.current++; presentationTimers.current.forEach(clearTimeout); presentationTimers.current = [];
    setMomentExemplu(null); setRezultatHarta(null);
    setFisa(e); setTab((t) => t === "eveniment" ? "ev" : t);
    setVizualizare({ rezultat: e, data: dataEveniment(e) ?? dataCurenta.current, key: ++eventPresentationKey.current, focus: true });
    if (previous === e) return;
    activRef.current = e; setEvenimentActiv(e); setEventPulse((k) => k + 1);
    if (debounceEvent.current) clearTimeout(debounceEvent.current);
    const date = dataEveniment(e);
    if (!date) return;
    if (date === dataCurenta.current && dataEveniment(previous) === date) return;
    networkRequest.current?.abort();
    debounceEvent.current = programeazaEveniment(debounceEvent.current, () => {
      dataCurenta.current = date; setData(date);
      void incarca(date, scenaCurenta.current);
    });
  }, [incarca]);
  const explicaEveniment = useCallback((e: Obiect) => {
    setEvenimentDetalii({ ...e, data: typeof e.data === "string" ? e.data : "" }); setTab("eveniment");
    if (e["standardizare"] != null) setStandard({ rezultat: e, text: e["text_original"], animat: false });
  }, []);
  const veziElementEveniment = async (id: string) => {
    if (debounceEvent.current) clearTimeout(debounceEvent.current);
    const event = evenimentDetalii ?? activRef.current;
    const date = dataEveniment(event);
    const index = evenimente.indexOf(event as Eveniment);
    if (event && index >= 0) {
      activRef.current = event; setEvenimentActiv(event); setEventPulse((k) => k + 1);
      setSelectieEveniment((s) => ({ index, key: s.key + 1 }));
    }
    if (date && date !== dataCurenta.current) {
      dataCurenta.current = date; setData(date);
      await incarca(date, scenaCurenta.current);
    }
    await veziPeHarta(id);
  };
  const activeDate = momentExemplu ?? dataEveniment(evenimentActiv) ?? (search.exemplu ? data : null);
  const touchedIds = useMemo(() => {
    if (!Array.isArray(evenimentActiv?.elemente_atinse)) return [];
    return [...new Set(evenimentActiv.elemente_atinse.flatMap((value: unknown) => {
      const id = typeof value === "string" || typeof value === "number" ? value : obiect(value).element_id ?? obiect(value).id;
      return id == null ? [] : [String(id)];
    }))] as string[];
  }, [evenimentActiv]);
  const verificaOm = async () => {
    const selected = selectedRef.current;
    if (!selected || !elemLaData || elemLaData["verificat_om"] === true || verificareBusy) return;
    const id = String(elemLaData.element_id ?? selected);
    setVerificareBusy(true); setVerificareEroare(null);
    try {
      const result = await marcheazaVerificat(getApiBase(), id);
      if (!result.ok) {
        setVerificareEroare({ id: selected, mesaj: `Nu s-a putut marca${result.detail ? ` · ${result.detail}` : ""}` });
        return;
      }
      cache.current.clear("normal");
      await incarca(dataCurenta.current, "normal", true);
      if (selectedRef.current === selected) await alege(selected);
    } finally { setVerificareBusy(false); }
  };
  const cauta = () => {
    const found = cautaElement(geo, cautare);
    const id = found?.properties?.element_id ?? found?.properties?.id;
    if (id == null) { setCautareMesaj("Niciun rezultat"); return; }
    setCautareMesaj(null);
    setStraturi((s) => ({ ...s, gis: true, rapoarte: true, predictii: true, verificat: true }));
    void veziPeHarta(String(id));
  };

  arataExemplu.current = (demo, date) => {
    const index = gasesteEveniment(demo, evenimenteRef.current);
    const event = evenimenteRef.current[index] ?? null;
    const focus = focusApi(demo["focus"] ?? event?.["focus"]);
    if (event) {
      setFisa(event); setVizualizare({ rezultat: { ...event, focus }, data: date, key: ++eventPresentationKey.current, focus: true });
      setStandard({ rezultat: event, text: event["text_original"], animat: false });
      const decizie = obiect(obiect(event["standardizare"]).decizie);
      const ids = elementeAtinse(event);
      setRezultatHarta({ key: ++presentationKey.current, data: date, focus: null, ids, popups: ids.slice(0, 1).map((id) => ({ id, text: textApi(decizie.text), scor: decizie.scor, banda: decizie["banda"] })) });
    } else if (focus) setRezultatHarta({ key: ++presentationKey.current, data: date, focus, ids: [], popups: [] });
  };
  const procesatEchipa = async (rezultat: Obiect, text: string) => {
    const key = ++presentationKey.current;
    presentationTimers.current.forEach(clearTimeout); presentationTimers.current = [];
    setStandard({ rezultat, text, animat: true });
    setVizualizare(null); setFisa(null); setFocusIds([]);
    setMomentExemplu(null);
    if (debounceEvent.current) clearTimeout(debounceEvent.current);
    cache.current.clear("normal");
    await incarcaEv("ultima", "normal", rezultat.event_id);
    if (key !== presentationKey.current) return;
    const date = dataCurenta.current;
    await incarca(date, "normal", true);
    if (key !== presentationKey.current) return;
    const show = () => {
      if (key !== presentationKey.current) return;
      setFisa({ ...rezultat, data: date, text_original: text });
      setVizualizare({ rezultat, data: date, key: ++eventPresentationKey.current, focus: true });
      const changes = Array.isArray(rezultat.schimbari) ? rezultat.schimbari.filter((x: unknown) => x && typeof x === "object").map(obiect) : [];
      const decizie = obiect(obiect(rezultat["standardizare"]).decizie);
      setRezultatHarta({ key, data: date, focus: null, ids: changes.flatMap((c: Obiect) => c.element_id == null ? [] : [String(c.element_id)]),
        popups: changes.slice(0, 3).flatMap((c: Obiect) => c.element_id == null ? [] : [{ id: String(c.element_id), text: textApi(obiect(c.decizie).text ?? decizie.text), scor: c["scor"] ?? c.scor_dupa ?? decizie.scor, banda: c["banda"] ?? decizie["banda"], tip: c.tip_element ?? geoRef.current?.features?.find((f: Obiect) => String(f.properties?.element_id) === String(c.element_id))?.properties?.tip_element ?? "—" }]) });
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) show();
    else presentationTimers.current.push(setTimeout(show, 2400));
  };
  const salveaza = () => {
    const v = draft.trim().replace(/\/+$/, "");
    localStorage.setItem(API_KEY, v);
    setApiBase(v); setSetari(false);
  };
  const refreshPrezent = useCallback(async (result: Obiect) => {
    if (debounceEvent.current) clearTimeout(debounceEvent.current);
    presentationKey.current++; presentationTimers.current.forEach(clearTimeout); presentationTimers.current = [];
    setFisa(null); setVizualizare(null); setRezultatHarta(null); setFocusIds([]);
    cache.current.clear();
    await incarcaEv("ultima", "normal", result.event_id);
    const today = azi(); dataCurenta.current = today; setData(today); setMomentExemplu(today);
    await incarca(today, "normal", true);
    const focus = focusApi(result["focus"]);
    if (focus) setRezultatHarta({ key: ++presentationKey.current, data: today, focus, ids: [], popups: [] });
  }, [incarcaEv, incarca]);
  const tracking = useTracking(apiBase, data, refreshPrezent);
  const sters = async (result: Obiect) => {
    inchideIdentificare(); setElem(null); setElemErr(null);
    await refreshPrezent(result);
    toast.success(`Șters: ${textApi(obiect(result["stergere"])["n"])} elemente`);
  };
  const focusOprire = (stop: Obiect) => {
    const focus = focusApi(stop);
    if (focus) setRezultatHarta({ key: ++presentationKey.current, data: geoDate ?? data, focus: { ...focus, zoom: 18 }, ids: [], popups: [] });
  };

  return (
    <div className="gis-workspace flex h-dvh flex-col bg-background text-foreground">
      <header className="flex flex-wrap items-center gap-3 border-b px-4 py-2">
        <h1 className="font-display text-lg font-semibold">Model rețea JT care se actualizează singur</h1>
        <nav className="flex gap-1 text-sm">
          {([["harta", "Hartă"], ["tracking", "Tracking echipe"], ["raport", "Proces raport"]] as const).map(([k, t]) => (
            <Button key={k} size="sm" aria-pressed={ecran === k} variant={ecran === k ? "default" : "ghost"} onClick={() => { setEcran(k); if (k === "tracking") { setFisa(null); setVizualizare(null); setEchipa(null); setStandard(null); } else tracking.pauza(); }}>{t}</Button>
          ))}
        </nav>
        <p className="text-xs text-muted-foreground">Rețea actualizată la: <span className="font-mono">{ultimaActualizare ?? "—"}</span></p>
        <div className="ml-auto flex items-center gap-2 text-sm">
          <Button size="sm" onClick={() => void incarca(dataCurenta.current, scenaCurenta.current, true)} disabled={incarcare}>{incarcare ? "Se încarcă…" : "Reîncarcă"}</Button>
          <Button size="sm" variant="outline" onClick={() => setSetari((s) => !s)}>Setări</Button>
        </div>
      </header>
      {setari && (
        <div className="flex flex-wrap items-center gap-2 border-b bg-muted px-4 py-2 text-sm">
          <label htmlFor="api" className="font-mono text-xs">API_BASE</label>
          <input id="api" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="https://exemplu.ro/api"
            className="min-w-0 max-w-full flex-1 rounded border bg-card px-2 py-1 font-mono text-xs" />
          <Button size="sm" onClick={salveaza}>Salvează</Button>
        </div>
      )}
      <div className="relative flex min-h-0 flex-1 flex-col">
      <div className={`absolute inset-0 z-[2000] overflow-y-auto bg-background ${ecran === "raport" ? "" : "hidden"}`}><Raport onVezi={veziPeHarta} onProcesat={raportProcesat} readOnly={!poateScrie} legenda={legenda} sursaAleasa={sursaRaport} onSursa={setSursaRaport} onStandardizare={(r, text) => { textRaportLiber.current = text; setStandard({ rezultat: r, text, animat: true }); }} /></div>
      <div className="gis-toolbar">
        <form className="gis-search" role="search" onSubmit={(e) => { e.preventDefault(); cauta(); }}>
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input aria-label="Caută ID de element sau nume de stradă" placeholder="ID de element sau stradă" value={cautare} onChange={(e) => { setCautare(e.target.value); setCautareMesaj(null); }} />
        </form>
        <Button variant="outline" size="sm" aria-label="Încadrează rețeaua" onClick={() => setFitAllKey((k) => k + 1)}><Scan />Încadrează rețeaua</Button>
        <EchipeBara activa={echipa} onAlege={(s) => { setEcran("harta"); setEchipa(s as Echipa); }} />
        <Button variant="outline" size="sm" asChild><Link to="/" search={search.api ? { api: search.api } : {}} aria-label="Pagina de start"><House />Pagina de start</Link></Button>
        {cautareMesaj && <p role="status">{cautareMesaj}</p>}
        <span className="ml-auto font-mono">Data: {activeDate ?? "—"}</span>
      </div>
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
      <GisStraturi straturi={straturi} onStraturi={setStraturi} fundal={fundal} onFundal={setFundal} legenda={legenda} loading={legendaLoad} />
      {ecran === "tracking" && <TrackingPanel tracking={tracking} />}
      <div className="gis-map-column">
      <div className="presentation-panels">
        {echipa && <EchipaPanel key={echipa} echipa={echipa} onInchide={inchideEchipa} onRezultat={procesatEchipa} />}
        {standard && <StandardizarePanel rezultat={standard.rezultat} textOriginal={standard.text} animat={standard.animat} legenda={legenda} onInchide={inchideStandard} />}
      </div>
      <div className="gis-map">
        <ClientOnly fallback={<div className="h-full w-full bg-muted" />}>
          <Suspense fallback={<div className="h-full w-full bg-muted" />}>
            <ReteaMap data={geoVizibil} selectedId={selId} onSelect={alege} focusIds={focusIds} focusKey={focusKey} colorare="scor" selectedDate={geoDate ?? data} focusDate={focusDate}
              arataZona={straturi.zona} legenda={legenda} fundal={fundal} fitAllKey={fitAllKey} onCoord={setCoord} scaleContainer={scaleContainer} rezultatHarta={rezultatHarta}
              touchedIds={touchedIds} eventKey={eventPulse} eventDate={activeDate} vizualizare={vizualizare} tracking={ecran === "tracking" ? tracking.harta : null} trackingActive={ecran === "tracking"} />
          </Suspense>
        </ClientOnly>
        {eroare && (
          <div className="absolute left-1/2 top-6 z-[1000] -translate-x-1/2 rounded-lg border-2 border-destructive bg-card px-5 py-3 text-center shadow-lg">
            <p className="font-semibold text-destructive">{eroare}</p>
            <Button variant="link" size="sm" onClick={() => setSetari(true)}>Deschide setările</Button>
          </div>
        )}
      </div>
      {ecran === "tracking" && tracking.rezultat && <TrackingRezultat rezultat={tracking.rezultat} secunde={tracking.secunde} legenda={legenda} onFocus={focusOprire} />}
      {fisa && !(tab === "dece" && selId != null) && <FisaEveniment key={`${fisa.event_id ?? "result"}-${eventPresentationKey.current}`} eveniment={fisa} legenda={legenda} onInchide={inchideFisa} onExplica={explicaEveniment} onVezi={veziPeHarta} />}
      </div>
      {tab === "eveniment" && <aside className="absolute inset-y-0 left-0 z-[1100] w-full overflow-y-auto border-r bg-card sm:left-auto sm:right-0 sm:w-[400px]" aria-label="De ce?">
        <div className="gis-panel-heading"><h2 className="font-display font-semibold">De ce? · eveniment</h2><Button variant="ghost" size="icon" aria-label="Închide explicația" onClick={() => setTab("ev")}><X /></Button></div>
        {evenimentDetalii && <EvenimentDeCe eveniment={evenimentDetalii} onVezi={veziElementEveniment} />}
      </aside>}
      {tab === "dece" && <Identificare el={elemLaData} detalii={elem} selectedId={selId} loading={elemLoad} error={elemErr} legenda={legenda}
        onInchide={inchideIdentificare} onVerifica={() => void verificaOm()} verificareBusy={verificareBusy} verificareEroare={verificareEroare?.id === selId ? verificareEroare.mesaj : null}
        stergere={<StergereElement key={selId} el={elemLaData} base={apiBase} onSters={sters} />}
        verificare={<>{elemLaData && <Verificare el={elemLaData} busy={decisionBusy} readOnly={!poateScrie} onDecide={(d, m) => void decide(d, m)}
          feedback={decisionFeedback?.id === selId && decisionFeedback.error ? <p role="alert" className="text-destructive">{decisionFeedback.message} {decisionFeedback.detail}</p> : null} />}
          {decisionFeedback?.id === selId && !decisionFeedback.error && <div className="space-y-2"><p role="status">{decisionFeedback.message}</p>{decisionFeedback.result && <Schimbari compact rezultat={decisionFeedback.result} onVezi={veziPeHarta} />}</div>}</>} />}
      </div>
      <TimelineOrizontal evenimente={evenimente} activ={evenimentActiv} selectie={selectieEveniment} onActiv={activeEvent} onExplica={explicaEveniment} legenda={legenda} disabled={scenarioLoad || decisionBusy} />
      <div className="gis-map-status" aria-label="Starea hărții">
        <div ref={setScaleContainer} className="gis-scale-host" aria-label="Scara hărții" />
        <span className="font-mono" aria-label="Coordonatele cursorului">{coord ? `${coord[0].toFixed(5)}, ${coord[1].toFixed(5)}` : "—"}</span>
        <span>mod: {mod ?? "—"} · Extracție: {(() => { const s = semnExtractie(extractieCod); return s ? <span className={`semn-extractie ${s.clasa}`} title={s.tooltip}>{s.text}</span> : "—"; })()}</span>
      </div>
      </div>
    </div>
  );
}

