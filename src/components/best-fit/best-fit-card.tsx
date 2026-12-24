// Same "Before we dive in" card as the blog guides, for the club / league / school / tournament pages:
// placed before their first section heading. The page's <BestFit> opens the popup on click (data-bf-open).
import { bestFitCardCopy } from "@/lib/best-fit/card";

export function BestFitCard({ guide }: { guide: string }) {
  const c = bestFitCardCopy(guide);
  if (!c) return null;
  return (
    <aside className="bfc" aria-label="Find my best fit">
      <div className="bfc-t">
        <p className="bfc-k">{c.label}</p>
        <p className="bfc-h">{c.title}</p>
      </div>
      <button type="button" className="bfc-go" data-bf-open="" aria-haspopup="dialog">{c.cta}</button>
    </aside>
  );
}
