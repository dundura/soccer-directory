import data from "./ecnl-profiles.json";

/** ECNL club profile pages on MyGuestPlayers (Neil 2026-12-24): one page per club per side,
 *  /ecnl/girls/<slug> and /ecnl/boys/<slug>. Every fact comes from the two pillar ranking tables
 *  (ecnl-profiles.json is parsed from them and checked against the 141 ranking CSVs and the map data).
 *  slug = the table row id, r rank, n name, l "City, ST", c conference(s), nt national titles,
 *  ft finals trips, pb playoff berths, ct conference titles, t25 top-25 teams (null = n/a),
 *  g club guide slug, site official site, snm Soccer Near Me link + snl its label, ag age groups,
 *  rl also has ECNL RL teams, x/y the pillar map position (975x610). */
export type EcnlSide = "girls" | "boys";
export type EcnlProfile = {
  slug: string; r: number; n: string; l: string; c: string;
  nt: number | null; ft: number | null; pb: number | null; ct: number | null; t25: number | null;
  g: string; site: string; snm: string; snl: string; ag: string; rl: boolean; x: number; y: number;
};

export const ECNL_SIDES: EcnlSide[] = ["girls", "boys"];
export const ECNL_PILLAR: Record<EcnlSide, string> = {
  girls: "ecnl-girls-clubs-list-rankings-2026-27",
  boys: "ecnl-boys-clubs-list-rankings-2026-27",
};
export const ECNL_LABEL: Record<EcnlSide, string> = { girls: "ECNL Girls", boys: "ECNL Boys" };

const CDN = "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/blog";
/** The generic ECNL guide art (the club guides' cover image until per-club art exists). */
export const ECNL_GENERIC_ART: Record<EcnlSide, string> = {
  girls: `${CDN}/${ECNL_PILLAR.girls}/ecnl-girls-guide-generic.jpg`,
  boys: `${CDN}/${ECNL_PILLAR.boys}/ecnl-boys-guide-generic.jpg`,
};
/** True for the generic art: only then does the hero print the club name on the picture. Once a
 *  club's own ChatGPT art replaces the guide's cover image, the overlay switches off by itself. */
export function isGenericEcnlArt(src?: string | null): boolean {
  return !!src && /\/ecnl-(girls|boys)-guide-generic\.jpg$/.test(src.split("?")[0]);
}

/** Neil's per-club ChatGPT headers (2026-12-24), in public/blog-ecnl/guides: one for each of the 50
 *  clubs with a guide. The art already carries the club name, so these clubs get no text overlay. */
export function ecnlClubArt(side: EcnlSide, c: EcnlProfile): { header: string; social: string } | null {
  if (!c.g) return null;
  const base = `/blog-ecnl/guides/${c.g.replace(/-guest-play-2026-27$/, "")}-v2`; // pack 192 (titled + crest)
  return { header: `${base}.jpg`, social: `${base}-social.jpg` };
}

const ALL = data as Record<EcnlSide, EcnlProfile[]>;
const BY_SLUG: Record<EcnlSide, Map<string, EcnlProfile>> = {
  girls: new Map(ALL.girls.map((c) => [c.slug, c])),
  boys: new Map(ALL.boys.map((c) => [c.slug, c])),
};

/** Same club, different row name on the two sides (same city in both tables). */
const ALIASES: [string, string][] = [
  ["fc-dallas-youth", "fc-dallas"],
  ["mustang-sc", "mustang-soccer"],
  ["lv-heat-surf", "lv-heat-surf-sc"],
];

export function ecnlProfiles(side: EcnlSide): EcnlProfile[] {
  return ALL[side];
}
export function ecnlProfile(side: string, slug: string): EcnlProfile | null {
  if (side !== "girls" && side !== "boys") return null;
  return BY_SLUG[side].get(slug) ?? null;
}
export function ecnlProfilePath(side: EcnlSide, slug: string): string {
  return `/ecnl/${side}/${slug}`;
}
/** The same club's page on the other side, if it has one. */
export function ecnlOtherSide(side: EcnlSide, slug: string): { side: EcnlSide; club: EcnlProfile } | null {
  const other: EcnlSide = side === "girls" ? "boys" : "girls";
  const alias = ALIASES.find(([g, b]) => (side === "girls" ? g : b) === slug);
  const otherSlug = alias ? (side === "girls" ? alias[1] : alias[0]) : slug;
  const club = BY_SLUG[other].get(otherSlug);
  return club ? { side: other, club } : null;
}
/** The profile for one of the 50 club guide posts (slug <club>-ecnl-<side>-guest-play-2026-27). */
export function ecnlProfileForGuide(guideSlug: string): { side: EcnlSide; club: EcnlProfile } | null {
  const m = guideSlug.match(/-ecnl-(girls|boys)-guest-play-2026-27$/);
  if (!m) return null;
  const side = m[1] as EcnlSide;
  const club = ALL[side].find((c) => c.g === guideSlug);
  return club ? { side, club } : null;
}
export function ecnlConferences(c: EcnlProfile): string[] {
  return c.c.split(/,\s*|;\s*/).filter(Boolean);
}
export function ecnlState(c: EcnlProfile): string {
  return /, ([A-Z]{2})$/.exec(c.l)?.[1] ?? "";
}
/** "Ann Arbor, MI", or "" when the ECNL club finder doesn't list the club. */
export function ecnlPlace(c: EcnlProfile): string {
  return /, [A-Z]{2}$/.test(c.l) ? c.l : "";
}

/** Pillar ranking table: each club's name links to its profile page (done at render time, the DB
 *  row is unchanged). The 25 clubs with a guide keep a small "Guide" link next to the name; the
 *  official-site link moves to the profile page. */
export function linkEcnlPillarRows(html: string, side: EcnlSide): string {
  html = html.replace("Clubs in the top 25 link to their own guide; the rest link to their official site, where ECNL lists one.", "Tap a club's name for its profile page; the top 25 also link to their own guide.");
  return html.replace(/(<tr id="club-([^"]+)"><td>\d+<\/td><td>)(.*?)(<\/td>)/g, (all, open: string, slug: string, cell: string, close: string) => {
    const club = BY_SLUG[side].get(slug);
    if (!club) return all;
    const name = cell.replace(/<[^>]+>/g, "");
    const guide = club.g ? ` <a class="ec-guide" href="/blog/${club.g}">Guide</a>` : "";
    return `${open}<a href="${ecnlProfilePath(side, slug)}">${name}</a>${guide}${close}`;
  });
}
