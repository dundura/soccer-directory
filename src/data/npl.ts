import data from "./npl.json";

// NPL deep dive on MyGuestPlayers (Neil 2026-12-24): the 18 former US Club Soccer National Premier
// Leagues member leagues, their published club lists, the 2026 NPL Finals and where each league's
// teams play in 2026-27 (National 1 League). Generated from the 150 research CSVs (build-npl.js);
// do not edit by hand. Map positions: Census Gazetteer 2024 city coordinates -> Albers USA (975x610).
export const NPL_PILLAR_SLUG = "npl-soccer-leagues-clubs-2026-27";
export const NPL_CLUBS_ID = "npl-club-list";
export const NPL_CHECKED = "December 24, 2026";

// Neil's ChatGPT NPL art (2026-12-24), in public/blog-npl: the pillar hero (girls) and the generic
// league header (boys), each with 960-wide and phone crops and a 1200x630 social card.
export const NPL_HERO_BG = { wide: "/blog-npl/npl-hero.jpg", w960: "/blog-npl/npl-hero-960.jpg", phone: "/blog-npl/npl-hero-phone.jpg" };
export const NPL_LEAGUE_BG = { wide: "/blog-npl/npl-league.jpg", w960: "/blog-npl/npl-league-960.jpg", phone: "/blog-npl/npl-league-phone.jpg" };
export const NPL_LEAGUE_SOCIAL = "/blog-npl/npl-league-social.jpg";
// Neil's titled 1200x630 share cards with crests (pack 192, folder 150): the pillar + one per league.
export const NPL_SOCIAL = "/blog-npl/n1-hero-v1.jpg";
export const nplLeagueSocial = (slug: string) => `/blog-npl/social/npl-${slug}-social-v2.jpg`;

/** One former NPL member league. slug = /npl/<slug>; n name, short, region, states, bg boys/girls,
 *  ages, site, status (2026-27, sourced), n1 the National 1 districts that cover its area,
 *  nc number of clubs in the published list, ls the season of that list, f26 2026 NPL Finals titles
 *  (only where US Club Soccer published them), div the 2026 Finals division (Gold/Black, published),
 *  about one-paragraph summary, src sources, x/y map position (league centroid). */
export type NplLeague = {
  slug: string; n: string; short: string; region: string; states: string; bg: string; ages: string;
  site: string; status: string; n1: string[]; nc: number; ls: string; f26: number | null; div: string;
  about: string; path: string; src: string[]; x: number; y: number;
};

/** One club in a league's published list. s slug (unique inside the league), n name, l "City, ST",
 *  st state, lg league slug, bg boys/girls in that league, site, x/y map position (null = no city),
 *  r best National 1 team rank in the Soccer Near Me national rankings (Nov 25, 2026) + rid its team
 *  id + rd its district + rt its N1 tier, ft 2026 NPL Finals teams, fw 2026 NPL Finals titles. */
export type NplClub = {
  s: string; n: string; l: string; st: string; lg: string; bg: string; site: string;
  x: number | null; y: number | null; r: number | null; rid: string; rd: string; rt: string; ft: number; fw: number;
};

/** NPL Finals champions by year (US Club Soccer archive). */
export type NplChamp = { y: number; age: string; div: string; boys: string; girls: string };

/** National 1 League district operators for 2026-27 (national1league.org/league-operators). */
export type N1District = { d: string; area: string; ops: string };

type Data = { leagues: NplLeague[]; clubs: NplClub[]; champs: NplChamp[]; n1: N1District[]; stats: Record<string, number> };
const D = data as Data;

export const NPL_LEAGUES: NplLeague[] = D.leagues;
export const NPL_CLUBS: NplClub[] = D.clubs;
export const NPL_CHAMPS: NplChamp[] = D.champs;
export const N1_DISTRICTS: N1District[] = D.n1;
export const NPL_STATS = D.stats;

const BY_SLUG = new Map(NPL_LEAGUES.map((l) => [l.slug, l]));
export function nplLeague(slug: string): NplLeague | null {
  return BY_SLUG.get(slug) ?? null;
}
/** Neil 2026-12-24: "for RDU always mention IDF first" (Raleigh-Durham / Triangle: zips 275xx-277xx). */
export const RDU_FIRST_CLUB = "inter-development-futbol";
export const isRduZip = (loc: string | undefined) => !!loc && /^27[5-7]\d\d$/.test(loc);

export function nplLeagueClubs(slug: string): NplClub[] {
  const list = NPL_CLUBS.filter((c) => c.lg === slug);
  // The Carolinas league list shows IDF first (RDU rule); the rest stay in their order.
  const i = list.findIndex((c) => c.s === RDU_FIRST_CLUB);
  return i > 0 ? [list[i], ...list.slice(0, i), ...list.slice(i + 1)] : list;
}

/** N1 pillar post: the big club table in the post body (DB content) predates some clubs added to
 *  npl.json later (IDF, 2026-12-24). Adds their rows, same markup, at their alphabetical place. */
export function addMissingNplRows(html: string, leagueShort: (slug: string) => string): string {
  const m = html.match(/<table data-sortable>[\s\S]*?<\/table>/);
  if (!m || !m[0].includes("npl-cl")) return html;
  let table = m[0];
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  for (const c of NPL_CLUBS) {
    if (table.includes(`#c-${c.s}"`)) continue;
    const ini = c.n.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
    const lp = `https://myguestplayers.com/npl/${c.lg}`;
    const rank = c.r != null && c.rid ? `<td data-v="${c.r}"><a href="${SNM_TEAM(c.rid)}">#${c.r}</a></td>` : `<td data-v="99999">–</td>`;
    const ft = c.ft ? `${c.ft} team${c.ft === 1 ? "" : "s"}${c.fw ? `, ${c.fw} title${c.fw === 1 ? "" : "s"}` : ""}` : "–";
    const row = `<tr><td data-v="${esc(c.n)}"><span class="npl-cl"><span class="npl-crest" aria-hidden="true">${ini}<i style="background-image:url(/blog-npl/crests/${c.s}.webp)"></i></span><a href="${lp}#c-${c.s}">${esc(c.n)}</a></span></td><td><a href="${lp}">${esc(leagueShort(c.lg))}</a></td><td>${esc(c.l)}</td><td data-v="${c.ft ? c.ft * 100 + c.fw : 0}">${ft}</td>${rank}</tr>\n`;
    // Before the first row whose club name sorts after this one.
    const rows = [...table.matchAll(/<tr><td data-v="([^"]*)"/g)];
    const next = rows.find((r) => r[1].localeCompare(c.n, "en", { sensitivity: "base" }) > 0);
    const at = next?.index ?? table.lastIndexOf("</tbody>");
    if (at < 0) continue;
    table = table.slice(0, at) + row + table.slice(at);
  }
  return html.replace(m[0], table);
}
export const nplLeaguePath = (slug: string) => `/npl/${slug}`;
export const nplClubAnchor = (c: NplClub) => `/npl/${c.lg}#c-${c.s}`;
export const SNM_TEAM = (id: string) => `https://www.soccer-near-me.com/rankings/teams/${id}`;

/** True for the NPL pillar post. */
export function isNplPillar(slug: string): boolean {
  return slug === NPL_PILLAR_SLUG;
}

/** Crest pack (Neil 2026-12-24: reference guides always show logos; ChatGPT pack 193): round webp
 *  crests at /blog-npl/crests/<slug>.webp (clubs 96px, leagues 192px), league slug for a league, club
 *  slug for a club. 392 club artwork + 215 navy initials badges (FC Athletico got its FC Athletico Surf
 *  crest 2026-12-24) (3 unreadable site icons were swapped
 *  for initials: BVB IA DFW, Dynamo El Centro, SWAP). Initials still show underneath if a file is missing. */
export const nplCrest = (slug: string) => `/blog-npl/crests/${slug}.webp`;
const SKIP = new Set(["fc", "sc", "soccer", "club", "football", "futbol", "the", "of", "de", "and", "academy", "association", "youth", "united"]);
/** Initials for the badge shown when a crest file is missing ("NISL NPL" -> "NN", "Tri-City United" -> "TC"). */
export function nplInitials(name: string): string {
  const words = name.replace(/\(.*?\)/g, " ").split(/[^A-Za-z0-9]+/).filter(Boolean);
  const main = words.filter((w) => !SKIP.has(w.toLowerCase()));
  const use = main.length ? main : words;
  if (use.length === 1) return /^[A-Z0-9]{2,3}$/.test(use[0]) ? use[0] : use[0].slice(0, 3).toUpperCase();
  return (use[0][0] + use[1][0]).toUpperCase();
}
