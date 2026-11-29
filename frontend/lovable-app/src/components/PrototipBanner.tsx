import type { Obiect } from "@/lib/rapoarte";

export default function PrototipBanner({ rezultat }: { rezultat: Obiect }) {
  if (rezultat["eronat_prototip"] !== true) return null;
  return <p role="alert" className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm font-semibold text-destructive">
    Eronat în cadrul prototipului: punctul e în afara zonei rețelei demonstrative și nu a fost aplicat.
  </p>;
}
