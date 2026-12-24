import data from "./camps.json";
import logoSlugs from "./camp-logos.json";

/** US youth soccer camps 2026-27 on MyGuestPlayers (Neil 2026-12-24): the pillar post
 *  /blog/youth-soccer-camps-2026-27 and one page per camp at /youth-soccer-camps/<slug>.
 *  Built from the 172 research CSVs (Downloads/To Do/172. US soccer camps deep dive/camps.csv); every
 *  fact was checked on the camp's official page. Blank = not published, never guessed.
 *  s slug, n name, o organizer, t type, sp specialty, se season, c city, st state (US = nationwide),
 *  rg region, ag ages, g gender, d26 2026 dates (as held), d27 2027 / winter 2026-27 dates, p price,
 *  url official site, src source page, chk date checked, note, ov overnight option, lg logo slug. */
export type Camp = {
  s: string; n: string; o: string; t: string; sp: string; se: string; c: string; st: string; rg: string;
  ag: string; g: string; d26: string; d27: string; p: string; url: string; src: string; chk: string; note: string;
  ov: boolean; lg: string;
};

export const CAMP_PILLAR = "youth-soccer-camps-2026-27";
export const CAMP_PILLAR_PATH = `/blog/${CAMP_PILLAR}`;
export const CAMP_UPDATED = "2026-12-24";

const DIR = "/blog-camps";
/** Neil's ChatGPT art (2026-12-24). The pillar hero is the titled 1600x900 header; camp pages use the
 *  generic camp picture cut to its photo side (the left side of the original carries a title). */
export const CAMP_ART = {
  hero: `${DIR}/camps-hero.jpg`,
  social: `${DIR}/camps-social.jpg`,
  generic: `${DIR}/camp-generic.jpg`,
  genericSocial: `${DIR}/camp-generic-social.jpg`,
};

/** Organizer logos (200px webp in public/blog-camps/logos/<slug>.webp), taken from each organizer's own
 *  site. Initials badge when we don't have one; never an invented crest. */
const LOGOS = new Set(logoSlugs as string[]);
export function campLogo(c: Camp): string | null {
  return LOGOS.has(c.lg) ? `${DIR}/logos/${c.lg}.webp` : null;
}

export const CAMPS = data as Camp[];
const BY_SLUG = new Map(CAMPS.map((c) => [c.s, c]));

export const STATE_NAMES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware",
  DC: "Washington, D.C.", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa",
  KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota",
  MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey",
  NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon",
  PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah",
  VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", US: "Nationwide",
};

/** Type labels, in the order the pillar lists them. */
export const CAMP_TYPES: { t: string; label: string; one: string }[] = [
  { t: "day", label: "Day camps", one: "Day camp" },
  { t: "pro club", label: "Pro club camps", one: "Pro club camp" },
  { t: "college", label: "College-run camps", one: "College-run camp" },
  { t: "overnight", label: "Overnight camps", one: "Overnight camp" },
  { t: "national company", label: "National camp brands", one: "National camp brand" },
  { t: "specialty", label: "Specialty camps", one: "Specialty camp" },
  { t: "holiday", label: "Holiday and break camps", one: "Holiday / break camp" },
];
export function campType(c: Camp) {
  return CAMP_TYPES.find((x) => x.t === c.t) ?? CAMP_TYPES[0];
}

export function camp(slug: string): Camp | null {
  return BY_SLUG.get(slug) ?? null;
}
export function campPath(slug: string): string {
  return `/youth-soccer-camps/${slug}`;
}
/** "Chapel Hill, NC", "Multiple cities, TX" or "Nationwide". */
export function campPlace(c: Camp): string {
  if (c.st === "US") return "Nationwide";
  if (/^multiple/i.test(c.c)) return `Multiple cities, ${c.st}`;
  if (!c.c) return STATE_NAMES[c.st] ?? c.st;
  return `${c.c}, ${c.st}`;
}
/** Next published dates first (2027 / winter), else the 2026 dates as held. */
export function campWhen(c: Camp): string {
  const d = c.d27 || c.d26;
  return d.length > 70 ? `${d.slice(0, 67)}...` : d;
}

/** Other camps in the same state (nationwide brands: other national brands). */
export function campsNearby(c: Camp, n = 8): Camp[] {
  return CAMPS.filter((x) => x.s !== c.s && x.st === c.st).slice(0, n);
}
/** Camps of the same type elsewhere, same region first. */
export function campsLikeThis(c: Camp, n = 6): Camp[] {
  return CAMPS.filter((x) => x.s !== c.s && x.t === c.t && x.st !== c.st)
    .sort((a, b) => Number(b.rg === c.rg) - Number(a.rg === c.rg) || a.n.localeCompare(b.n))
    .slice(0, n);
}

/** Compact rows for the type-to-pick search: [slug, name, place, when, type, logo URL or ""]. */
export type CampPick = [string, string, string, string, string, string];
export function campPicks(): CampPick[] {
  return CAMPS.map((c) => [c.s, c.n, campPlace(c), campWhen(c), campType(c).one, campLogo(c) ?? ""]);
}
