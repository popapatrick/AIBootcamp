import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Braces, MapPin, Network, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useApiConfig } from "@/hooks/use-api-config";
import { searchIntro } from "@/lib/navigation";
import { listeDemo, resetDemo } from "@/lib/demo";
import { numeEchipa, textApi } from "@/lib/standardizare";
import { type Obiect } from "@/lib/rapoarte";
import introImage from "@/assets/retea-intro.jpg";

export const Route = createFileRoute("/")({
  validateSearch: searchIntro,
  head: () => ({ meta: [
    { title: "Un model de rețea care se ține singur la zi" },
    { name: "description", content: "Rapoartele echipelor devin date standardizate, actualizări ale rețelei și predicții pe hartă." },
    { property: "og:title", content: "Un model de rețea care se ține singur la zi" },
    { property: "og:description", content: "Explorează exemplele demonstrative și rețeaua JT actualizată din rapoartele echipelor." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Intro,
});

const PASI = [
  { icon: Braces, titlu: "Standardizare cu AI", text: "Textul liber al raportului devine date structurate." },
  { icon: Network, titlu: "Modelul își actualizează rețeaua", text: "Fiecare schimbare primește scor și culoare." },
  { icon: MapPin, titlu: "Predicție pe hartă", text: "Tot ce lipsește e propus pe străzi, cu acuratețe, neaplicat până se confirmă." },
];
function Intro() {
  const search = Route.useSearch();
  const { apiBase } = useApiConfig();
  const [exemple, setExemple] = useState<Obiect[]>([]);
  const [loading, setLoading] = useState(false);
  const [confirmare, setConfirmare] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const apiSearch = search.api ? { api: search.api } : {};
  useEffect(() => {
    const controller = new AbortController();
    if (!apiBase) { setExemple([]); return; }
    setLoading(true);
    void listeDemo(apiBase, controller.signal).then((list) => { if (!controller.signal.aborted) setExemple(list.slice(0, 4)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [apiBase]);
  const reseteaza = async () => {
    if (busy) return;
    setBusy(true); setMesaj(null); setError(false);
    const result = await resetDemo(apiBase);
    setBusy(false); setConfirmare(false);
    setError(!result.ok); setMesaj(result.ok ? `Demo resetat (${textApi(result.evenimente)} evenimente)` : "Nu s-a putut reseta");
  };
  return <div className="intro-page">
    <header className="intro-hero">
      <img src={introImage} alt="Stâlpi și cabluri ale rețelei electrice de-a lungul unei străzi" width={1536} height={768} />
      <div className="intro-hero-content"><h1>Un model de rețea care se ține singur la zi</h1><p>Rapoartele echipelor devin date standardizate; modelul își actualizează rețeaua, scorul de acuratețe și predicțiile, iar tu vezi totul pe hartă.</p></div>
    </header>
    <section className="intro-section" aria-labelledby="how-title"><h2 id="how-title">Cum funcționează</h2><div className="intro-steps">{PASI.map((p, i) => <article tabIndex={0} key={p.titlu} className="intro-step"><div className="flex items-center justify-between"><p.icon className="size-6 text-primary" aria-hidden="true" /><span className="font-mono text-muted-foreground">0{i + 1}</span></div><h3>{p.titlu}</h3><p>{p.text}</p></article>)}</div></section>
    <section className="intro-section border-t" aria-labelledby="examples-title"><h2 id="examples-title">Exemple</h2>{loading ? <p role="status">Se încarcă…</p> : !exemple.length ? <p role="status">Exemplele nu sunt disponibile</p> : <div className="intro-examples">{exemple.map((c, i) => <article key={i} tabIndex={0} className="intro-example" onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) { e.preventDefault(); e.currentTarget.querySelector<HTMLAnchorElement>("a")?.click(); } }}><span className="standard-method">{numeEchipa(c["sursa"])}</span><h3>{textApi(c["titlu"])}</h3><p>{textApi(c.descriere)}</p><Button variant="outline" asChild><Link to="/harta" search={{ ...apiSearch, exemplu: c }}>Vezi pe hartă<ArrowRight /></Link></Button></article>)}</div>}</section>
    <section className="intro-section intro-actions"><Button size="lg" asChild><Link to="/harta" search={apiSearch}>Intră în hartă<ArrowRight /></Link></Button><Button size="lg" variant="outline" onClick={() => setConfirmare(true)} disabled={busy}><RotateCcw />{busy ? "Se resetează…" : "Resetează demo"}</Button>{mesaj && <p role={error ? "alert" : "status"} className={error ? "text-destructive" : "text-foreground"}>{mesaj}</p>}</section>
    <footer className="intro-section border-t py-5 text-muted-foreground">Date fictive, rețea demonstrativă.</footer>
    <AlertDialog open={confirmare} onOpenChange={(open) => { if (!busy) setConfirmare(open); }}><AlertDialogContent className="intro-confirm"><AlertDialogHeader><AlertDialogTitle>Resetează demo</AlertDialogTitle><AlertDialogDescription>Modelul revine la starea de start și rapoartele trimise se șterg. Continui?</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><Button variant="outline" disabled={busy} onClick={() => setConfirmare(false)}>Anulează</Button><Button disabled={busy} onClick={() => void reseteaza()}>{busy ? "Se resetează…" : "Resetează"}</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}
