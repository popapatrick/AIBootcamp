import { badgeDecizie } from "@/lib/scenarii";
import type { Obiect } from "@/lib/rapoarte";

export default function EvenimentBadge({ eveniment }: { eveniment: Obiect }) {
  const badge = badgeDecizie(eveniment);
  return <span className={badge.className}>{badge.text}</span>;
}
