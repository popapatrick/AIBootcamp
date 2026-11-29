import { obiect, type Obiect } from "@/lib/rapoarte";
import { listaExemple } from "@/lib/standardizare";
import { invalideazaCacheDemo } from "@/lib/timeline";

export async function listeDemo(base: string, signal: AbortSignal): Promise<Obiect[]> {
  try { const r = await fetch(`${base}/demo/exemple`, { signal }); return r.ok ? listaExemple(await r.json()) : []; } catch { return []; }
}
export async function resetDemo(base: string): Promise<{ ok: boolean; evenimente?: unknown }> {
  if (!base) return { ok: false };
  try {
    const r = await fetch(`${base}/demo/reset`, { method: "POST" });
    if (!r.ok) return { ok: false };
    const result = obiect(await r.json().catch(() => ({})));
    invalideazaCacheDemo();
    return { ok: true, evenimente: result["evenimente"] };
  } catch { return { ok: false }; }
}
