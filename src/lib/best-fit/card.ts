// "Before we dive in" best-fit card (Neil 2026-12-24, ChatGPT design: To Do 207 kits): one per guide,
// right after the intro and before section 01. Short: label + headline + button, no question count.
// Plain HTML so it can sit inside a blog body; the button carries data-bf-open, which the page's
// <BestFit> listens for and opens the same wizard popup (focus returns to the button on close).
// Styles: best-fit.css (.mgp-fit). Photo: girls kit on girls guides, boys kit on boys guides, and on
// mixed guides it alternates by page so both get used.
import { GUIDES, bfHeadline, bfHeadlineLong, type Gender } from "./shared";

export type BestFitCardCopy = { label: string; title: string; titleLong: string; cta: string; kit: "boys" | "girls" };

export function bestFitCardCopy(guide: string, g?: Gender, path = ""): BestFitCardCopy | null {
  const ui = GUIDES[guide];
  if (!ui) return null;
  const fixed = ui.fixedG ?? (g === "girls" || g === "boys" ? g : undefined) ?? (ui.gender?.boysFirst ? "boys" : undefined);
  let h = 0;
  for (const ch of path || guide) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const kit = fixed === "girls" ? "girls" : fixed === "boys" ? "boys" : h % 2 ? "girls" : "boys";
  return { label: "Before we dive in", title: bfHeadline(guide), titleLong: bfHeadlineLong(guide), cta: "Find my best fit", kit };
}

const ARROW = `<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>`;

export function bestFitCardHtml(guide: string, g?: Gender, path = ""): string {
  const c = bestFitCardCopy(guide, g, path);
  if (!c) return "";
  return `<div class="mgp-fit mgp-fit-${c.kit}"><aside aria-label="Find my best fit"><div><div class="mgp-fit-k">${c.label}</div><div class="mgp-fit-h" role="heading" aria-level="2"><span class="bf-hl-d">${c.titleLong}</span><span class="bf-hl-m">${c.title}</span></div><button type="button" aria-haspopup="dialog" data-bf-open>${c.cta} ${ARROW}</button></div></aside></div>`;
}

/** Puts the card just before the body's first H2 (section 01), or at the top when there is none. */
export function withBestFitCard(body: string, guide: string, g?: Gender, path = ""): string {
  const card = bestFitCardHtml(guide, g, path);
  if (!card || body.includes('class="mgp-fit ')) return body;
  const i = body.search(/<h2[\s>]/i);
  return i < 0 ? card + body : body.slice(0, i) + card + body.slice(i);
}
