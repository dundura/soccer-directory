// Same "Before we dive in" card as the blog guides, for the club / league / school / tournament pages:
// placed before their first section heading. The page's <BestFit> opens the popup on click (data-bf-open).
import { bestFitCardHtml } from "@/lib/best-fit/card";
import type { Gender } from "@/lib/best-fit/shared";

export function BestFitCard({ guide, g, path }: { guide: string; g?: Gender; path?: string }) {
  const html = bestFitCardHtml(guide, g, path);
  return html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : null;
}
