// College soccer in Canada on MyGuestPlayers (Neil 2026-12-24): every U SPORTS (university) and CCAA
// (college) men's and women's soccer program, the pillar post and one profile page per school at
// /canada-college-soccer/<slug>. The program list is generated from the 154 research CSVs
// (canada-college-data.ts); this file holds the helpers.
import { CANADA_PROGRAMS, type CanadaProgram } from "./canada-college-data";
export { CANADA_PROGRAMS, type CanadaProgram };

export const CANADA_PILLAR_SLUG = "college-soccer-in-canada-2026-27";
export const CANADA_PILLAR = `/blog/${CANADA_PILLAR_SLUG}`;
export const CANADA_TABLE_ID = "canada-programs";
/** Static Lambert outline (Natural Earth provinces), positions precomputed offline. */
export const CANADA_MAP = { w: 1000, h: 404, src: "/canada-map/canada.svg" } as const;
export const CANADA_CDN = "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/blog/college-soccer-in-canada-2026-27";
// Neil's ChatGPT campus art (Dec 24, 2026): wide hero band (+960 / phone crops), 1600x900 cover, 1200x630 share card.
export const CANADA_HERO_BG = {
  wide: `${CANADA_CDN}/canada-college-soccer-hero-bg.jpg`,
  w960: `${CANADA_CDN}/canada-college-soccer-hero-bg-960.jpg`,
  phone: `${CANADA_CDN}/canada-college-soccer-hero-bg-phone.jpg`,
};
export const CANADA_COVER = `${CANADA_CDN}/college-soccer-in-canada.jpg`;
// Share card since pack 192 (set 154): Neil's titled 1200x630 banner, served from public/blog-canada.
export const CANADA_SOCIAL = { url: "https://myguestplayers.com/blog-canada/college-soccer-in-canada-v2.jpg", width: 1200, height: 630 };

export const CONFERENCES: { id: string; assoc: "U SPORTS" | "CCAA"; name: string; long: string; region: string }[] = [
  { id: "canada-west", assoc: "U SPORTS", name: "Canada West", long: "Canada West Universities Athletic Association", region: "BC, Alberta, Saskatchewan, Manitoba" },
  { id: "oua", assoc: "U SPORTS", name: "OUA", long: "Ontario University Athletics", region: "Ontario" },
  { id: "rseq-u", assoc: "U SPORTS", name: "RSEQ", long: "Réseau du sport étudiant du Québec (university)", region: "Quebec" },
  { id: "aus", assoc: "U SPORTS", name: "AUS", long: "Atlantic University Sport", region: "Atlantic Canada" },
  { id: "pacwest", assoc: "CCAA", name: "PACWEST", long: "Pacific Western Athletic Association", region: "British Columbia" },
  { id: "acac", assoc: "CCAA", name: "ACAC", long: "Alberta Colleges Athletic Conference", region: "Alberta" },
  { id: "ocaa", assoc: "CCAA", name: "OCAA", long: "Ontario Colleges Athletic Association", region: "Ontario" },
  { id: "rseq-c", assoc: "CCAA", name: "RSEQ", long: "Réseau du sport étudiant du Québec (college Division 1)", region: "Quebec" },
  { id: "acaa", assoc: "CCAA", name: "ACAA", long: "Atlantic Collegiate Athletic Association", region: "Atlantic Canada" },
  { id: "mcac", assoc: "CCAA", name: "MCAC", long: "Manitoba Colleges Athletic Conference", region: "Manitoba" },
];

export const canadaPath = (slug: string) => `/canada-college-soccer/${slug}`;
/** School crests (Neil 2026-12-24, ChatGPT pack 197; reference guides always show logos): one 192px round
 *  webp per program at /blog-canada/crests/<slug>.webp. 65 are the school's athletics logo; the rest are
 *  navy initials badges (27 from the pack, 19 made because the only logo found was a tiny 32-60px icon). */
export const CANADA_CREST_BASE = "/blog-canada/crests";
export const canadaCrest = (slug: string) => `${CANADA_CREST_BASE}/${slug}.webp`;
/** Pillar HTML: the school crest in front of each program name in the full list (render-time; the DB row is unchanged). */
export function addCanadaCrests(html: string): string {
  return html.replace(/<td><a href="(?:https:\/\/myguestplayers\.com)?\/canada-college-soccer\/([a-z0-9-]+)">/g, (all, slug: string) =>
    CANADA_PROGRAMS.some((p) => p.slug === slug)
      ? `<td class="bl-club"><img class="bl-crest" src="${canadaCrest(slug)}" alt="" width="28" height="28" loading="lazy" decoding="async" />${all.slice(4)}`
      : all,
  );
}
export const canadaProgram = (slug: string) => CANADA_PROGRAMS.find((p) => p.slug === slug) ?? null;
export const conferenceOf = (p: CanadaProgram) => CONFERENCES.find((c) => c.id === p.conf)!;
export const confLabel = (p: CanadaProgram) => `${p.assoc} · ${conferenceOf(p).name}${p.div ? ` ${p.div}` : ""}`;
export const genders = (p: CanadaProgram) => (p.m && p.w ? "Men's and women's" : p.m ? "Men's only" : "Women's only");
export const PROVINCES: Record<string, string> = {
  BC: "British Columbia", AB: "Alberta", SK: "Saskatchewan", MB: "Manitoba", ON: "Ontario", QC: "Quebec",
  NB: "New Brunswick", NS: "Nova Scotia", PE: "Prince Edward Island", NL: "Newfoundland and Labrador",
};
