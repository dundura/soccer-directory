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
const BY_SLUG_ALL = new Set(INDEP_CLUBS.map((c) => c.slug));
const BY_GUIDE_SLUGS = new Set(INDEP_CLUBS.filter((c) => c.g).map((c) => c.g!));

/** Neil's ChatGPT art for 157 (2026-12-24), in public/blog-mlsnext: the pillar hero (headline baked in)
 *  and one header per top-10 guide, each with a 1200x630 "-social.jpg" twin for sharing. */
const ART = "/blog-mlsnext";
export const INDEP_PILLAR_ART = {
  header: `${ART}/best-independent-mls-next-academies-hero-v2.jpg`, // pack 192 (-v2 files)
  w960: `${ART}/best-independent-mls-next-academies-hero-v2-960.jpg`,
  social: `${ART}/best-independent-mls-next-academies-social-v2.jpg`,
};
/** Header + share image for the pillar or a top-10 guide; null for any other post. */
export function indepArt(postSlug: string): { header: string; social: string } | null {
  if (postSlug === INDEP_PILLAR_SLUG) return { header: INDEP_PILLAR_ART.header, social: INDEP_PILLAR_ART.social };
  const m = postSlug.match(/^(.+)-mls-next-academy-guide-2026-27$/);
  if (!m || !BY_GUIDE_SLUGS.has(postSlug)) return null;
  return { header: `${ART}/${m[1]}-mls-next-guide-v2.jpg`, social: `${ART}/${m[1]}-mls-next-guide-v2-social.jpg` };
}
/** Share image for the club profile pages that have no art of their own. */
export const INDEP_SHARE = INDEP_PILLAR_ART.social;

/** Club crests (Neil's rule: logos everywhere), 200px webp in public/blog-mlsnext/crests/<slug>.webp.
 *  Clubs listed here have no usable crest yet and show their initials instead. */
const NO_CREST = new Set(["chula-vista-fc"]); // Neil's file is cropped (crest cut off on the right)
export const indepCrest = (slug: string): string | null => (NO_CREST.has(slug) || !BY_SLUG_ALL.has(slug) ? null : `${ART}/crests/${slug}.webp`);

const MLS_CDN = "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/blog/mls-academies-guide-guest-play-2026-27";
/** Stadium photo behind the club profile heroes (same photo as the MLS academy hero). */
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
    ...(indepCrest(c.slug) ? { k: indepCrest(c.slug)! } : { ki: clubInitials(c.n) }),
    ...(c.g ? { g: `/blog/${c.g}` } : {}),
    ...(c.snm ? { s: `/rankings/teams/${c.snm}`, sl: "Rankings" } : {}),
  }));
}

/** Club initials for the crest fallback ("FC Delco" -> "FD", "Total Futbol Academy" -> "TFA"). */
export function clubInitials(name: string): string {
  const words = name.replace(/\(.*?\)/g, " ").split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (words.length === 1 && /^[A-Z0-9]{2,4}$/.test(words[0])) return words[0];
  return (words.length > 1 ? words.slice(0, 3).map((w) => w[0]) : [words[0]?.slice(0, 2) ?? "?"]).join("").toUpperCase();
}

/** Pillar/guide HTML: put each club's crest (or initials) in front of its name in the tables. Links to
 *  /mls-next/<slug> or a top-10 guide are matched; the DB row is unchanged (render-time only). */
export function addIndepCrests(html: string): string {
  return html.replace(/<td><a href="(?:https:\/\/myguestplayers\.com)?\/(?:mls-next\/([a-z0-9-]+)|blog\/([a-z0-9-]+))">/g, (all, prof?: string, guide?: string) => {
    const c = prof ? BY_SLUG.get(prof) : guide ? BY_GUIDE.get(guide) : undefined;
    if (!c) return all;
    const src = indepCrest(c.slug);
    const mark = src
      ? `<img class="bl-crest" src="${src}" alt="" width="28" height="28" loading="lazy" decoding="async" />`
      : `<span class="bl-crest bl-crest-i" aria-hidden="true">${clubInitials(c.n)}</span>`;
    return `<td class="bl-club">${mark}${all.slice(4)}`;
  });
}
