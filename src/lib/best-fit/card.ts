// "Before we dive in" best-fit card (Neil 2026-12-24; short: label + headline + button, no question count): one per guide article, right after the intro and
// before section 01. Plain HTML so it can sit inside a blog body; its button carries data-bf-open,
// which the page's <BestFit> (popup) listens for and opens the wizard. Styles: best-fit.css (.bfc-*).
import { GUIDES } from "./shared";

export type BestFitCardCopy = { label: string; title: string; cta: string };

export function bestFitCardCopy(guide: string): BestFitCardCopy | null {
  const ui = GUIDES[guide];
  if (!ui) return null;
  return {
    label: "Before we dive in",
    title: `Which ${ui.noun} fit your player?`,
    cta: "Find my best fit",
  };
}

export function bestFitCardHtml(guide: string): string {
  const c = bestFitCardCopy(guide);
  if (!c) return "";
  return `<aside class="bfc" aria-label="Find my best fit"><div class="bfc-t"><p class="bfc-k">${c.label}</p><p class="bfc-h">${c.title}</p></div><button type="button" class="bfc-go" data-bf-open aria-haspopup="dialog">${c.cta}</button></aside>`;
}

/** Puts the card just before the body's first H2 (section 01), or at the top when there is none. */
export function withBestFitCard(body: string, guide: string): string {
  const card = bestFitCardHtml(guide);
  if (!card || body.includes('class="bfc"')) return body;
  const i = body.search(/<h2[\s>]/i);
  return i < 0 ? card + body : body.slice(0, i) + card + body.slice(i);
}
