import data from "./mlsnext-independent.json";
import type { EcnlMapClub } from "./ecnl-map";

/** Best independent MLS NEXT academies on MyGuestPlayers (Neil 2026-12-24): every MLS NEXT
 *  Homegrown Division club that isn't run by an MLS team or another pro club, ranked on published
 *  numbers, with a profile page each at /mls-next/<slug> and a guide for the top 10.
 *  Generated from the 157 research (build-157.mjs); do not edit by hand.
 *  r rank, n name, alt search words, l "City, ST", st state, conf Homegrown Division conference (if
 *  known), ad also fields Academy Division teams, t25/t50/t100 MLS NEXT teams in the Soccer Near Me
 *  national top 25/50/100 (any boys age group, Nov 25, 2026), best its best national rank (team
 *  name bt, age ba, Soccer Near Me team id snm), cf/ct MLS NEXT Cup finals reached / titles won
 *  2024-2026, gf Generation adidas Cup finals 2024-2026, pro sourced pro alumni ("Name (club)"; ...),
 *  site official website, founded year, cost published cost line, g guide slug (top 10), x/y map
 *  position (Albers USA 975x610; null when the club's city isn't published), src source links used on
 *  the profile. */
export type IndepClub = {
  slug: string; r: number; n: string; alt?: string; l: string; st: string; conf?: string; ad: boolean;
  t25: number; t50: number; t100: number; best: number | null; bt?: string; ba?: string; snm?: string;
  cf: number; ct: number; gf: number; pro?: string; site?: string; founded?: string; cost?: string;
  note?: string; g?: string; x: number | null; y: number | null; src?: { label: string; url: string }[];
};
/** Pro-linked Homegrown Division clubs (USL, MLS NEXT Pro or a foreign pro club): listed, not ranked. */
export type ProLinkedClub = { n: string; st: string; why: string };
/** Academy Division clubs that aren't MLS or pro-run (state + best ranked team). */
export type AdClub = { n: string; st: string; best: number | null; isNew?: boolean; of?: string };

type Data = { updated: string; clubs: IndepClub[]; proLinked: ProLinkedClub[]; academy: AdClub[] };
const D = data as Data;

export const INDEP_PILLAR_SLUG = "best-independent-mls-next-academies-2026-27";
export const INDEP_RANKING_ID = "independent-mls-next-ranking";
export const INDEP_TOP = 30;
export const INDEP_CLUBS: IndepClub[] = D.clubs;
export const INDEP_PRO_LINKED = D.proLinked;
export const INDEP_ACADEMY = D.academy;
export const INDEP_UPDATED = D.updated;

const MLS_CDN = "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/blog/mls-academies-guide-guest-play-2026-27";
/** Generic stadium photo until Neil's ChatGPT hero lands (same photo as the MLS academy hero). */
export const INDEP_HERO_BG = {
  wide: `${MLS_CDN}/mls-academy-hero-bg.jpg`,
  w960: `${MLS_CDN}/mls-academy-hero-bg-960.jpg`,
  phone: `${MLS_CDN}/mls-academy-hero-bg-phone.jpg`,
};

const BY_SLUG = new Map(INDEP_CLUBS.map((c) => [c.slug, c]));
const BY_GUIDE = new Map(INDEP_CLUBS.filter((c) => c.g).map((c) => [c.g!, c]));

export const indepProfile = (slug: string) => BY_SLUG.get(slug) ?? null;
export const indepProfilePath = (slug: string) => `/mls-next/${slug}`;
export const indepForGuide = (guideSlug: string) => BY_GUIDE.get(guideSlug) ?? null;

/** "pillar" for the ranking post, "guide" for one of the top-10 club guides, otherwise null. */
export function indepMode(slug: string): "pillar" | "guide" | null {
  if (slug === INDEP_PILLAR_SLUG) return "pillar";
  return BY_GUIDE.has(slug) ? "guide" : null;
}

/** The pillar map: one dot per ranked club, grouped by state for the filter. */
export function indepMapClubs(): EcnlMapClub[] {
  return INDEP_CLUBS.filter((c) => c.x != null && c.y != null).map((c) => ({
    r: c.r, n: c.n, l: c.l, c: c.st, x: c.x as number, y: c.y as number,
    p: indepProfilePath(c.slug),
    ...(c.g ? { g: `/blog/${c.g}` } : {}),
    ...(c.snm ? { s: `/rankings/teams/${c.snm}`, sl: "Rankings" } : {}),
  }));
}
