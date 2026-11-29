import { campuriPas, faraPozitie, geocodareLizibila, procent, valoare, type Obiect } from "@/lib/rapoarte";

export default function GeocodarePas({ pas }: { pas: Obiect }) {
  const r = campuriPas(pas);
  const campuri = ["lat", "lon", "precizie_m", "metoda", "status", "acuratete", "motiv"] as const;
  return <div className="mt-3 text-sm">
    {faraPozitie(pas) && <span className="change-badge change-conflict mb-2">fără poziție</span>}
    <dl className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] gap-x-3 gap-y-2">
      {campuri.map((camp) => <div className="contents" key={camp}>
        <dt className="text-muted-foreground">{camp === "precizie_m" ? "precizie (m)" : camp === "acuratete" ? "acuratețe" : camp}</dt>
        <dd className="min-w-0 break-words font-medium">{camp === "metoda" || camp === "status" ? geocodareLizibila(r[camp]) : camp === "acuratete" ? procent(r[camp]) : camp === "lat" || camp === "lon" ? typeof r[camp] === "number" && Number.isFinite(r[camp]) ? String(r[camp]).replace(".", ",") : "—" : valoare(r[camp])}</dd>
      </div>)}
    </dl>
  </div>;
}
