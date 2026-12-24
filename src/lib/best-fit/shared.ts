// "Find my best fit" wizard (Neil 2026-12-24): shared, client-safe part. One question per screen
// (boys/girls -> birth year -> where you live -> level -> travel), then the results page
// /best-fit?guide=..&g=..&by=..&loc=..&lvl=..&tr=.. shows the top 3 and offers all 10 by email.
//
// Adding a guide: add a GuideUi entry here (questions/options), a matcher in ./match.ts, and map the
// guide's page slugs in guideForSlug() below. See docs/best-fit-wizard.md.

export type Gender = "girls" | "boys";
export type Travel = "local" | "state" | "any";
export type Opt = { v: string; label: string; sub?: string };

export type Answers = { g: Gender; by: number; loc: string; lvl: string; tr: Travel };

export type GuideUi = {
  key: string;
  /** "ECNL clubs", shown in the launcher and the results heading. */
  name: string;
  /** Plural noun for the matches: "clubs", "academies". */
  noun: string;
  level: { title: string; opts: Opt[] };
  /** false: the guide has no travel question (world academies are all far away). */
  travel: boolean;
};

export const TRAVEL_OPTS: { v: Travel; label: string; sub: string }[] = [
  { v: "local", label: "Close to home", sub: "About 50 miles" },
  { v: "state", label: "Anywhere in my state", sub: "Or a short drive over the line" },
  { v: "any", label: "Anywhere", sub: "We'll travel for the right fit" },
];

export const GUIDES: Record<string, GuideUi> = {
  ecnl: {
    key: "ecnl",
    name: "ECNL clubs",
    noun: "clubs",
    level: {
      title: "Which level are you aiming for?",
      opts: [
        { v: "ecnl", label: "ECNL", sub: "The top level" },
        { v: "rl", label: "ECNL RL", sub: "The regional league, one step below" },
        { v: "any", label: "Not sure yet", sub: "Show me both" },
      ],
    },
    travel: true,
  },
  mls: {
    key: "mls",
    name: "MLS academies",
    noun: "academies",
    level: {
      title: "How high are you aiming?",
      opts: [
        { v: "top10", label: "A top-10 academy", sub: "The strongest pro pathways" },
        { v: "top20", label: "A top-20 academy", sub: "Strong pathway, more options" },
        { v: "any", label: "Any MLS academy", sub: "Closest first" },
      ],
    },
    travel: true,
  },
  world: {
    key: "world",
    name: "world football academies",
    noun: "academies",
    level: {
      title: "Where in the world?",
      opts: [
        { v: "europe", label: "Anywhere in Europe" },
        { v: "iberia", label: "Spain & Portugal" },
        { v: "west", label: "England, France & Netherlands" },
        { v: "southam", label: "South America" },
        { v: "any", label: "Anywhere", sub: "The best academies in the world" },
      ],
    },
    travel: false,
  },
};

/** 2026-27 season: birth-year age groups, U-age = 2027 - birth year. */
export const SEASON_END = 2027;
export const BIRTH_YEARS = Array.from({ length: 12 }, (_, i) => 2008 + i); // 2008 (U19) .. 2019 (U8)
export const uAge = (by: number) => SEASON_END - by;

export const US_STATES: [string, string][] = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"], ["CO", "Colorado"], ["CT", "Connecticut"],
  ["DE", "Delaware"], ["DC", "District of Columbia"], ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"],
  ["IN", "Indiana"], ["IA", "Iowa"], ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"], ["ME", "Maine"], ["MD", "Maryland"],
  ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"], ["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"],
  ["NE", "Nebraska"], ["NV", "Nevada"], ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"],
  ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"], ["PA", "Pennsylvania"],
  ["RI", "Rhode Island"], ["SC", "South Carolina"], ["SD", "South Dakota"], ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"],
  ["VT", "Vermont"], ["VA", "Virginia"], ["WA", "Washington"], ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
];

export const isZip = (s: string) => /^\d{5}$/.test(s);
export const isState = (s: string) => US_STATES.some(([c]) => c === s);

/** Parse and validate answers from the URL / API body. Null when anything is missing or invalid. */
export function parseAnswers(guideKey: string, q: Record<string, string | string[] | undefined>): Answers | null {
  const one = (k: string) => { const v = q[k]; return (Array.isArray(v) ? v[0] : v ?? "").toString().trim(); };
  const guide = GUIDES[guideKey];
  if (!guide) return null;
  const g = one("g"); const by = Number(one("by")); const loc = one("loc").toUpperCase(); const lvl = one("lvl"); const tr = one("tr") || "any";
  if (g !== "girls" && g !== "boys") return null;
  if (!BIRTH_YEARS.includes(by)) return null;
  if (!isZip(loc) && !isState(loc)) return null;
  if (!guide.level.opts.some((o) => o.v === lvl)) return null;
  if (!TRAVEL_OPTS.some((o) => o.v === tr)) return null;
  return { g, by, loc, lvl, tr: tr as Travel };
}

/** The guide page the wizard was opened on ("/blog/<slug>", "/ecnl/girls/<club>"), for "Back to the guide". */
export const FROM_RE = /^\/(?:blog|ecnl)\/[a-z0-9-]+(?:\/[a-z0-9-]+)?$/;

export function answersQuery(guideKey: string, a: Answers, from?: string): string {
  const p = new URLSearchParams({ guide: guideKey, g: a.g, by: String(a.by), loc: a.loc, lvl: a.lvl, tr: a.tr });
  if (from) p.set("from", from);
  return p.toString();
}

/** One match, as shown on the results page and in the email. */
export type Match = {
  name: string;
  /** Crest/logo URL, or "" for the initials badge. */
  logo: string;
  /** "Ann Arbor, MI" */
  place: string;
  /** "#1 ECNL Girls" */
  level: string;
  why: string;
  /** Absolute URL of the club's page on MyGuestPlayers. */
  href: string;
  miles?: number;
};

export function initials(name: string): string {
  const w = name.replace(/\(.*?\)/g, "").split(/[\s-]+/).filter((x) => /^[A-Za-z0-9]/.test(x));
  if (w[0] && /^[A-Z0-9]{2,4}$/.test(w[0])) return w[0]; // NCFC, MVLA
  const out = w.map((x) => (/^[A-Z]{2,3}$/.test(x) ? x : x[0].toUpperCase())).join("");
  return (out || "?").slice(0, 3);
}
