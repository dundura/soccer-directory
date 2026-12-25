import data from "./tournaments.json";
import logoSlugs from "./tournament-logos.json";

/** Youth soccer tournaments 2026-27 on MyGuestPlayers (Neil 2026-12-24): the pillar post
 *  /blog/youth-soccer-tournaments-2026-27 and one profile page per event at /youth-tournaments/<slug>
 *  (myguestplayers.com/tournaments already serves the Soccer Near Me listings page).
 *  Built from the 147 research CSV (Downloads/To Do/147. Youth soccer tournaments/tournaments.csv) by
 *  tournaments-build.mjs; every fact has a source URL there. Blank = not published, never guessed.
 *  s slug, n name, o organiser, c city, st state/province, co country, rg region, m usual month(s),
 *  mi first month (1-12, 0 unknown), d 2026-27 dates text, ds/de ISO start/end (only when published),
 *  ag ages, g gender, lv level, f format, t type, fee, tm teams, gp guest players (per rules or "check the rules"),
 *  url official site, src source page, chk date checked, note, x/y US map position (975x610, Albers USA) or null. */
export type Tournament = {
  s: string; n: string; o: string; c: string; st: string; co: string; rg: string;
  m: string; mi: number; d: string; ds: string; de: string;
  ag: string; g: string; lv: string; f: string; t: string;
  fee: string; tm: string; gp: string; url: string; src: string; chk: string; note: string;
  x: number | null; y: number | null; lat: number | null; lng: number | null;
};

export const TOURNAMENT_PILLAR = "youth-soccer-tournaments-2026-27";
export const TOURNAMENT_PILLAR_PATH = `/blog/${TOURNAMENT_PILLAR}`;
export const TOURNAMENT_UPDATED = "2026-12-24";

const CDN_DIR = "/blog-tournaments";
/** Neil's ChatGPT art (2026-12-24): pillar hero (1600x900 + 960 and phone cuts), pillar share card,
 *  and the generic tournament picture every event page uses (+ its 1200x630 social cut for /card). */
export const TOURNAMENT_ART = {
  hero: `${CDN_DIR}/tournaments-hero-v2.jpg`, // pack 192: titled art with logos
  hero960: `${CDN_DIR}/tournaments-hero-v2-960.jpg`,
  phone: `${CDN_DIR}/tournaments-hero-phone.jpg`,
  social: `${CDN_DIR}/tournaments-social-v2.jpg`,
  generic: `${CDN_DIR}/tournament-generic.jpg`,
  genericSocial: `${CDN_DIR}/tournament-generic-social.jpg`,
};

const HERO_CDN = "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/uploads/mgp-heroes";
/** Neil's per-event titled art (pack 224, 2026-12-24): every one of the 249 events has a 1600x900 hero
 *  (+ 960 cut) and a 1200x630 share card on CloudFront. */
export function tournamentArt(slug: string): { hero: string; hero960: string; social: string } {
  const b = `${HERO_CDN}/youth-tournaments/${slug}`;
  return { hero: `${b}-hero.jpg`, hero960: `${b}-hero-960.jpg`, social: `${b}-social.jpg` };
}

/** Event logos (200px webp in public/blog-tournaments/logos/<slug>.webp). Neil's rule: logos everywhere,
 *  initials when an event has none. */
const LOGOS = new Set(logoSlugs as string[]);
export function tournamentLogo(slug: string): string | null {
  return LOGOS.has(slug) ? `${CDN_DIR}/logos/${slug}.webp` : null;
}

export const TOURNAMENTS = data as Tournament[];
const BY_SLUG = new Map(TOURNAMENTS.map((t) => [t.s, t]));

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Types, in the order the pillar and the hero chips show them, with their section anchors. */
export const TOURNAMENT_TYPES: { t: string; label: string; id: string }[] = [
  { t: "National championship", label: "National championships", id: "national-championships" },
  { t: "Regional championship", label: "Regional championships", id: "regional-championships" },
  { t: "College showcase", label: "College showcases", id: "college-showcases" },
  { t: "Elite league event", label: "Elite league events", id: "elite-league-events" },
  { t: "Major tournament", label: "Major tournaments", id: "major-tournaments" },
  { t: "Holiday tournament", label: "Holiday tournaments", id: "holiday-tournaments" },
  { t: "State cup", label: "State cups", id: "state-cups" },
  { t: "International tournament", label: "International", id: "international-tournaments" },
];

export function tournament(slug: string): Tournament | null {
  return BY_SLUG.get(slug) ?? null;
}
export function tournamentPath(slug: string): string {
  return `/youth-tournaments/${slug}`;
}
export function isUs(t: Tournament): boolean {
  return t.co === "USA";
}
/** "Richmond, VA" or "Gothenburg, Sweden". */
export function tournamentPlace(t: Tournament): string {
  if (isUs(t)) return [t.c, t.st].filter(Boolean).join(", ");
  return [t.c, t.co].filter(Boolean).join(", ");
}
/** True when the published dates are already over (a fall 2026 edition): next dates not posted yet. */
export function isPast(t: Tournament): boolean {
  return !!t.ds && (t.de || t.ds) < TOURNAMENT_UPDATED;
}
/** Upcoming published dates (start ISO). Past editions don't count. */
export function hasDates(t: Tournament): boolean {
  return !!t.ds && !isPast(t);
}
const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
/** "Jul 18 to Jul 24, 2027", a past edition note, or the usual month. */
export function whenText(t: Tournament): string {
  if (isPast(t)) return `Last held ${shortDate(t.ds)}${t.m ? ` · usually ${t.m}` : ""}`;
  if (t.ds) return t.de && t.de !== t.ds ? `${shortDate(t.ds)} to ${shortDate(t.de)}` : shortDate(t.ds);
  if (t.d) return t.d.length > 70 ? `${t.d.slice(0, 67)}...` : t.d;
  return t.m ? `Usually ${t.m}` : "";
}
export function typeInfo(t: Tournament) {
  return TOURNAMENT_TYPES.find((x) => x.t === t.t) ?? TOURNAMENT_TYPES[4];
}

function dist(a: Tournament, b: Tournament): number {
  if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) return Infinity;
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/** Closest other events (same country), nearest first. State cups only link to other state cups' neighbours sparingly. */
export function nearbyTournaments(t: Tournament, n = 6): Tournament[] {
  return TOURNAMENTS.filter((x) => x.s !== t.s && x.co === t.co && dist(t, x) < 900)
    .sort((a, b) => dist(t, a) - dist(t, b))
    .slice(0, n);
}
/** Other events usually held in the same month (any country), US first for US events. */
export function sameMonthTournaments(t: Tournament, n = 8): Tournament[] {
  if (!t.mi) return [];
  return TOURNAMENTS.filter((x) => x.s !== t.s && x.mi === t.mi && x.t !== "State cup")
    .sort((a, b) => Number(b.co === t.co) - Number(a.co === t.co) || a.n.localeCompare(b.n))
    .slice(0, n);
}

/** Compact rows for the type-to-pick search: [slug, name, place, when, type, logo URL or ""]. */
export type TournamentPick = [string, string, string, string, string, string];
export function tournamentPicks(): TournamentPick[] {
  return TOURNAMENTS.map((t) => [t.s, t.n, tournamentPlace(t), t.m, t.t, tournamentLogo(t.s) ?? ""]);
}

/** Map dots (US events with a lower-48 position). */
export type TournamentDot = { s: string; n: string; l: string; m: string; t: string; x: number; y: number; d: string; lg: string };
export function tournamentDots(): TournamentDot[] {
  return TOURNAMENTS.filter((t) => t.x != null && t.y != null).map((t) => ({ s: t.s, n: t.n, l: tournamentPlace(t), m: t.m, t: t.t, x: t.x as number, y: t.y as number, d: whenText(t), lg: tournamentLogo(t.s) ?? "" }));
}

export function isTournamentPillar(slugOrUrl: string): boolean {
  const slug = slugOrUrl.replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop() ?? "";
  return slug === TOURNAMENT_PILLAR;
}
