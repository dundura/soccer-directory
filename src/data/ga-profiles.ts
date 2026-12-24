import data from "./ga-profiles.json";
import { ECNL_LABEL, ecnlProfile, ecnlProfilePath, type EcnlSide } from "./ecnl-profiles";
import type { EcnlClub } from "./ecnl-clubs";
import type { EcnlMapClub } from "./ecnl-map";

/** Girls Academy (GA) club pages on MyGuestPlayers (Neil 2026-12-24): the pillar post
 *  girls-academy-clubs-list-rankings-2026-27 and one profile page per member club at
 *  /girls-academy/<slug>. Every fact comes from the 152 research CSVs (ga-profiles.json is built from
 *  them by ga-build.py in that folder; do not edit by hand).
 *  slug club id, r rank, n name, l "City, ST", c conference, nt GA national titles (2021-2026),
 *  nf national finals reached (title games, incl. wins), cct / ccf GA Champions Cup (and its 2021-22
 *  predecessor, the Champions League) titles / finals reached,
 *  t25 GA teams in the national top 25 now, tr GA teams in the national rankings now, asp also fields
 *  GA Aspire teams, site official site, snm Soccer Near Me link + snl its label, ecnl the same club's
 *  ECNL profile pages, note a short published fact (e.g. a move to ECNL), g guide slug, x/y map spot. */
export type GaProfile = {
  slug: string; r: number; n: string; l: string; c: string;
  nt: number; nf: number; cct: number; ccf: number; t25: number; tr: number;
  asp: boolean | null; site: string; snm: string; snl: string;
  ecnl: { side: EcnlSide; slug: string }[]; note: string; g: string; x: number; y: number;
};
type GaData = { updated: string; rankingsDate: string; conferences: [string, string, number][]; clubs: GaProfile[] };

const D = data as GaData;
const BY_SLUG = new Map(D.clubs.map((c) => [c.slug, c]));

export const GA_LABEL = "Girls Academy";
export const GA_PILLAR = "girls-academy-clubs-list-rankings-2026-27";
export const GA_RANKING_ID = "ga-ranking";
export const GA_UPDATED = D.updated;
export const GA_RANKINGS_DATE = D.rankingsDate;
export const GA_CONFERENCES = D.conferences;

const CDN = "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/blog";
/** Placeholder art until Neil's ChatGPT GA headers arrive (brief in To Do\152): the generic
 *  ECNL girls stadium photos, which carry no text or logos. Swap these paths for the GA files. */
export const GA_ART = {
  hero: { wide: `${CDN}/ecnl-girls-clubs-list-rankings-2026-27/ecnl-girls-hero-bg.jpg`, w960: `${CDN}/ecnl-girls-clubs-list-rankings-2026-27/ecnl-girls-hero-bg-960.jpg`, phone: `${CDN}/ecnl-girls-clubs-list-rankings-2026-27/ecnl-girls-hero-bg-phone.jpg` },
  generic: `${CDN}/ecnl-girls-clubs-list-rankings-2026-27/ecnl-girls-guide-generic.jpg`,
};

export function gaProfiles(): GaProfile[] {
  return D.clubs;
}
export function gaProfile(slug: string): GaProfile | null {
  return BY_SLUG.get(slug) ?? null;
}
export function gaProfilePath(slug: string): string {
  return `/girls-academy/${slug}`;
}
export function isGaPillar(slugOrUrl: string): boolean {
  const slug = slugOrUrl.replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop() ?? "";
  return slug === GA_PILLAR;
}
export function gaState(c: GaProfile): string {
  return /, ([A-Z]{2})$/.exec(c.l)?.[1] ?? "";
}
export function gaPlace(c: GaProfile): string {
  return /, [A-Z]{2}$/.test(c.l) ? c.l : "";
}
export function gaConfId(conf: string): string {
  return `ga-conf-${conf.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

/** The club's ECNL profile pages that exist (same club in both leagues, e.g. its ECNL boys side). */
export function gaEcnlLinks(c: GaProfile): { label: string; href: string }[] {
  return c.ecnl
    .filter((e) => ecnlProfile(e.side, e.slug))
    .map((e) => ({ label: `${c.n} ${ECNL_LABEL[e.side]} profile`, href: ecnlProfilePath(e.side, e.slug) }));
}

/** Hero search rows, in the ECNL search's shape: [rank, name, state, conference, slug, guide]. */
export function gaSearchClubs(): EcnlClub[] {
  return D.clubs.map((c) => [c.r, c.n, gaState(c), c.c, c.slug, c.g]);
}

/** Pillar map dots (EcnlMap shape): profile page link + Soccer Near Me link. */
export function gaMapClubs(): EcnlMapClub[] {
  return D.clubs.map((c) => ({
    r: c.r, n: c.n, l: gaPlace(c) || "Location not listed", c: c.c, x: c.x, y: c.y,
    p: gaProfilePath(c.slug),
    ...(c.g ? { g: `/blog/${c.g}` } : {}),
    ...(c.snm ? { s: c.snm.replace(/^https:\/\/www\.soccer-near-me\.com/, ""), sl: c.snl } : {}),
  }));
}

/** Pillar ranking table: each club name links to its profile page (render time; the DB row keeps
 *  plain names so the post reads fine anywhere). Rows look like <tr id="ga-club-<slug>">. */
export function linkGaPillarRows(html: string): string {
  return html.replace(/(<tr id="ga-club-([^"]+)"[^>]*><td[^>]*>\d+<\/td><td[^>]*>)(.*?)(<\/td>)/g, (all, open: string, slug: string, cell: string, close: string) => {
    const club = BY_SLUG.get(slug);
    if (!club || /<a\b/.test(cell)) return all;
    const guide = club.g ? ` <a class="ec-guide" href="/blog/${club.g}">Guide</a>` : "";
    return `${open}<a href="${gaProfilePath(slug)}">${cell}</a>${guide}${close}`;
  });
}
