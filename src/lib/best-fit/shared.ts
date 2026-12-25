// "Find my best fit" wizard (Neil 2026-12-24): shared, client-safe part. One question per screen,
// then the results page /best-fit?guide=..&g=..&by=..&loc=..&lvl=..&tr=..(&pr=..&wh=..) shows the
// top 3 and offers all 10 by email. Each guide picks its own questions (GuideUi.steps) and options.
//
// Adding a guide: add a GuideUi entry here (questions/options), a matcher in ./match.ts (or a pure
// matcher in ./matchers/ fed with the guide's data), and map the guide's page slugs in
// bestFitForSlug(). See docs/best-fit-wizard.md.

/** "both" is only offered by the tournaments guide ("I have a boys' and a girls' team"). */
export type Gender = "girls" | "boys" | "both";
/** "abroad" is only offered by the tournaments guide. */
export type Travel = "local" | "state" | "any" | "abroad";
/** ic: Lucide icon name for the answer tile (designs 03-14); see ICONS in best-fit.tsx. */
export type Opt = { v: string; label: string; sub?: string; ic?: string };

/** g gender; by birth year (or high-school graduation year for college guides; 0 = not asked);
 *  loc zip / US state (or a Canadian province / "US" for the Canada guide); lvl the guide's main
 *  choice; tr travel; pr "what matters most"; wh "when" (tournaments). */
export type Answers = { g: Gender; by: number; loc: string; lvl: string; tr: Travel; pr?: string; wh?: string };

/** The questions, in the order a guide asks them. */
export type Step = "g" | "by" | "loc" | "lvl" | "pr" | "wh" | "tr";

type Question = { title: string; opts: Opt[] };

export type GuideUi = {
  key: string;
  /** "ECNL clubs", shown in the results heading and the email. */
  name: string;
  /** Plural noun for the matches: "clubs", "academies", "programs", "tournaments". */
  noun: string;
  /** Small line above the first question ("College soccer"); ECNL uses "ECNL girls clubs". */
  label?: string;
  /** Asked last and not counted ("Optional"): the world guide's zip, for the closest MLS academy. */
  optional?: Step;
  steps: Step[];
  /** Gender question (default "Boys or girls?" Girls / Boys). */
  gender?: { title: string; girls: string; boys: string; both?: { label: string; sub: string }; boysFirst?: boolean; note?: string };
  /** Girls-only / boys-only guides skip the gender question. */
  fixedG?: Gender;
  /** "birth" (default): birth-year tiles. "grad": high-school graduation year (college guides). */
  /** tiles "u": U-age big, birth year small, youngest first (tournaments: "What age group is the team?"). */
  age?: { kind: "birth" | "grad"; title?: string; note?: string; tiles?: "u" };
  /** Location step: title and an info line under it (world: "Closest MLS academy to you"). */
  locQ?: { title: string; note?: string };
  /** "us" (default): zip or state. "canada": province tiles plus "I live in the US". */
  loc?: "us" | "canada";
  level: Question;
  pr?: Question;
  wh?: Question;
  /** Travel question (default: TRAVEL_OPTS, "How far will you travel?"). */
  travel?: Question;
};

export const TRAVEL_OPTS: { v: Travel; label: string; sub: string; ic: string }[] = [
  { v: "local", label: "Close to home", sub: "About 50 miles", ic: "House" },
  { v: "state", label: "Anywhere in my state", sub: "Or a short drive over the line", ic: "Map" },
  { v: "any", label: "Anywhere", sub: "We'll travel for the right fit", ic: "Plane" },
];
const TRAVEL_PLAIN: Question = { title: "How far will you travel?", opts: TRAVEL_OPTS.map(({ sub: _s, ...o }) => o) };
const TRAVEL: Question = { title: "How far will you travel?", opts: TRAVEL_OPTS };
const COLLEGE_TRAVEL: Question = {
  title: "How far from home?",
  opts: [
    { v: "local", label: "Within a few hours", ic: "Car" },
    { v: "state", label: "In my region", ic: "Map" },
    { v: "any", label: "Anywhere in the country", ic: "Plane" },
  ],
};
const MEN_WOMEN = { title: "Men's or women's soccer?", girls: "Women's", boys: "Men's" };
const STD: Step[] = ["g", "by", "loc", "lvl", "tr"];

export const GUIDES: Record<string, GuideUi> = {
  ecnl: {
    key: "ecnl", name: "ECNL clubs", noun: "clubs", steps: STD,
    age: { kind: "birth", note: "ECNL starts at U13. These are the clubs to watch." },
    level: {
      title: "Which level are you aiming for?",
      opts: [
        { v: "ecnl", label: "ECNL", sub: "The top level", ic: "Trophy" },
        { v: "rl", label: "ECNL RL", sub: "The regional league, one step below", ic: "Medal" },
        { v: "any", label: "Not sure yet", sub: "Show me both" },
      ],
    },
  },
  mls: {
    key: "mls", name: "MLS academies", noun: "academies", steps: STD, label: "MLS academies", gender: { title: "Boys or girls?", girls: "Girls", boys: "Boys", boysFirst: true },
    level: {
      title: "How high are you aiming?",
      opts: [
        { v: "top10", label: "A top-10 academy", sub: "The strongest pro pathways", ic: "Trophy" },
        { v: "top20", label: "A top-20 academy", sub: "Strong pathway, more options", ic: "Medal" },
        { v: "any", label: "Any MLS academy", sub: "Closest first", ic: "MapPin" },
      ],
    },
  },
  world: {
    key: "world", name: "academies", noun: "academies", steps: ["g", "by", "lvl", "loc"], optional: "loc", gender: { title: "Boys or girls?", girls: "Girls", boys: "Boys", boysFirst: true }, label: "World football academies",
    locQ: { title: "Closest MLS academy to you", note: "Your location is only used to find your closest MLS academy." },
    level: {
      title: "Where in the world?",
      opts: [
        { v: "europe", label: "Anywhere in Europe", ic: "Globe" },
        { v: "iberia", label: "Spain & Portugal", ic: "MapPin" },
        { v: "west", label: "England, France & Netherlands", ic: "Map" },
        { v: "southam", label: "South America", ic: "Earth" },
        { v: "any", label: "Anywhere", sub: "The best academies in the world" },
      ],
    },
  },
  tournaments: {
    key: "tournaments", name: "tournaments", noun: "tournaments", label: "Youth soccer tournaments",
    gender: { title: "Boys or girls?", girls: "Girls", boys: "Boys", both: { label: "Both", sub: "I have a boys' and a girls' team" } },
    steps: ["g", "by", "wh", "lvl", "loc", "tr"],
    age: { kind: "birth", title: "What age group is the team?", tiles: "u" },
    wh: {
      title: "When do you want to play?",
      opts: [
        { v: "spring", label: "Spring", sub: "Mar–May" },
        { v: "summer", label: "Summer", sub: "Jun–Aug" },
        { v: "fall", label: "Fall", sub: "Sep–Nov" },
        { v: "winter", label: "Winter", sub: "Dec–Feb" },
        { v: "holiday", label: "Holiday weekends", sub: "Memorial Day, Labor Day, Presidents Day, Columbus Day, Easter" },
        { v: "any", label: "Any time" },
      ],
    },
    level: {
      title: "What kind of event?",
      opts: [
        { v: "bracket", label: "Bracket tournament", sub: "Games and a trophy", ic: "Trophy" },
        { v: "showcase", label: "College showcase", sub: "Get seen by college coaches", ic: "GraduationCap" },
        { v: "intl", label: "International trip", sub: "Europe, South America and more", ic: "Plane" },
        { v: "cup", label: "State cup or championship", sub: "The road to nationals", ic: "Medal" },
        { v: "any", label: "Not sure", sub: "Show me the best mix" },
      ],
    },
    travel: {
      title: "How far will you travel?",
      opts: [
        { v: "local", label: "Day trip", sub: "About 2 hours", ic: "Car" },
        { v: "state", label: "Weekend drive", sub: "In my region", ic: "Map" },
        { v: "any", label: "Anywhere in the US", sub: "We'll fly", ic: "Plane" },
        { v: "abroad", label: "Abroad", ic: "Earth" },
      ],
    },
  },
  college: {
    key: "college", name: "college programs", noun: "programs", label: "College soccer", steps: ["g", "by", "lvl", "pr", "loc", "tr"],
    gender: MEN_WOMEN,
    age: { kind: "grad", title: "When does your player graduate high school?" },
    level: {
      title: "Which level fits?",
      opts: [
        { v: "d1", label: "NCAA D1", sub: "The top level", ic: "Trophy" },
        { v: "d2", label: "NCAA D2", sub: "Strong soccer, partial scholarships", ic: "Medal" },
        { v: "d3", label: "NCAA D3", sub: "No athletic scholarships, academic aid", ic: "BookOpen" },
        { v: "naia", label: "NAIA", sub: "Partial scholarships, simpler rules", ic: "Award" },
        { v: "juco", label: "Junior college", sub: "Two years, then transfer", ic: "School" },
        { v: "any", label: "Not sure yet", sub: "Help me decide" },
      ],
    },
    pr: {
      title: "What matters most?",
      opts: [
        { v: "money", label: "Athletic scholarship money", ic: "Wallet" },
        { v: "academics", label: "Strong academics", ic: "GraduationCap" },
        { v: "time", label: "Playing time early", ic: "Timer" },
        { v: "close", label: "Staying close to home", ic: "House" },
      ],
    },
    travel: COLLEGE_TRAVEL,
  },
  ga: {
    key: "ga", name: "Girls Academy clubs", noun: "clubs", steps: ["by", "loc", "lvl", "tr"], fixedG: "girls", label: "Girls Academy clubs", travel: TRAVEL_PLAIN,
    age: { kind: "birth", note: "GA starts at U13. These are the clubs to watch." },
    level: {
      title: "Which level?",
      opts: [
        { v: "ga", label: "GA", sub: "The national top level", ic: "Trophy" },
        { v: "aspire", label: "GA Aspire", sub: "The regional league, one step below", ic: "Medal" },
        { v: "any", label: "Not sure yet", sub: "Show me both" },
      ],
    },
  },
  mlsnext: {
    key: "mlsnext", name: "MLS NEXT clubs", noun: "clubs", steps: STD, label: "MLS NEXT divisions", gender: { title: "Boys or girls?", girls: "Girls", boys: "Boys", note: "MLS NEXT is for boys. Pick Girls to see the Girls Academy clubs near you instead." },
    age: { kind: "birth", note: "MLS NEXT starts at U13. These are the clubs to watch." },
    level: {
      title: "Which MLS NEXT division?",
      opts: [
        { v: "homegrown", label: "Homegrown Division", sub: "MLS club academies and a few top independents; usually free, the pro pathway", ic: "ShieldCheck" },
        { v: "academy", label: "Academy Division", sub: "Independent clubs, more teams and more spots", ic: "Users" },
        { v: "any", label: "Not sure yet", sub: "Show me both" },
      ],
    },
  },
  indep: {
    key: "indep", name: "independent MLS NEXT clubs", noun: "academies", steps: STD, label: "Independent MLS NEXT academies", gender: { title: "Boys or girls?", girls: "Girls", boys: "Boys", note: "MLS NEXT is for boys. Pick Girls to see the Girls Academy clubs near you instead." },
    age: { kind: "birth", note: "MLS NEXT starts at U13. These are the clubs to watch." },
    level: {
      title: "What matters most?",
      opts: [
        { v: "ranked", label: "Top-ranked teams", sub: "Nationally ranked in my age group", ic: "Trophy" },
        { v: "pro", label: "Pro pathway", sub: "Clubs that have sent players pro", ic: "TrendingUp" },
        { v: "close", label: "Close to home", ic: "House" },
      ],
    },
  },
  npl: {
    key: "npl", name: "N1 League clubs", noun: "clubs", steps: STD, label: "N1 League clubs (formerly NPL)",
    age: { kind: "birth", note: "Most N1 leagues start at U13 (some run younger teams at U9–U12)." },
    travel: { title: "How far will you travel?", opts: [{ v: "local", label: "Close to home", ic: "House" }, { v: "state", label: "Anywhere in my state", ic: "Map" }, { v: "any", label: "In my league's area", ic: "MapPin" }] },
    level: {
      title: "What are you looking for?",
      opts: [
        { v: "strong", label: "The strongest N1 teams", sub: "Nationally ranked or 2026 Finals teams", ic: "Trophy" },
        { v: "close", label: "A solid N1 team close to home", ic: "House" },
        { v: "any", label: "Not sure yet", sub: "Show me the best mix" },
      ],
    },
  },
  // US soccer pyramid pillar (2026-12-24): "which youth level near me?" Top leagues (ECNL / GA / MLS NEXT)
  // or N1, from the same data as those guides.
  pyramid: {
    key: "pyramid", name: "clubs", noun: "clubs", steps: STD, label: "The US soccer pyramid",
    level: {
      title: "Which level are you looking for?",
      opts: [
        { v: "top", label: "The top youth leagues", sub: "ECNL, Girls Academy, MLS NEXT", ic: "Trophy" },
        { v: "n1", label: "National 1 League (N1)", sub: "Formerly NPL", ic: "Award" },
        { v: "any", label: "Not sure yet", sub: "Show me the best mix near me" },
      ],
    },
  },
  hbcu: {
    key: "hbcu", name: "HBCU soccer programs", noun: "programs", label: "HBCU soccer", steps: ["g", "by", "lvl", "loc", "tr"],
    gender: MEN_WOMEN,
    age: { kind: "grad", title: "When does your player graduate high school?" },
    level: {
      title: "Which level?",
      opts: [
        { v: "NCAA D1", label: "NCAA D1", ic: "Trophy" },
        { v: "NCAA D2", label: "NCAA D2", ic: "Medal" },
        { v: "NAIA", label: "NAIA", ic: "Award" },
        { v: "any", label: "Not sure yet", sub: "Show me all" },
      ],
    },
    travel: { title: "How far from home?", opts: [COLLEGE_TRAVEL.opts[0], COLLEGE_TRAVEL.opts[1], { v: "any", label: "Anywhere", ic: "Plane" }] },
  },
  canada: {
    key: "canada", name: "Canadian college soccer programs", noun: "programs", label: "College soccer in Canada", steps: ["g", "loc", "lvl", "pr", "tr"],
    gender: MEN_WOMEN, loc: "canada",
    level: {
      title: "Which level?",
      opts: [
        { v: "U SPORTS", label: "U SPORTS", sub: "University soccer, the top level", ic: "GraduationCap" },
        { v: "CCAA", label: "CCAA", sub: "College soccer, smaller schools and 2-year programs", ic: "School" },
        { v: "any", label: "Not sure yet", sub: "Show me both" },
      ],
    },
    pr: {
      title: "What matters most?",
      opts: [
        { v: "titles", label: "A winning program", sub: "National and conference titles", ic: "Trophy" },
        { v: "close", label: "Close to home", ic: "House" },
        { v: "any", label: "Not sure", sub: "Show me the best mix" },
      ],
    },
    travel: {
      title: "How far will you go?",
      opts: [
        { v: "local", label: "My city or nearby", ic: "House" },
        { v: "state", label: "Anywhere in my province", ic: "Map" },
        { v: "any", label: "Anywhere in Canada", ic: "Plane" },
      ],
    },
  },
  collegeclub: {
    key: "collegeclub", name: "college club teams", noun: "teams", locQ: { title: "Where do you live, or where are you looking?" }, label: "College club soccer", steps: ["g", "loc", "lvl", "tr"],
    gender: { title: "Men's or women's club soccer?", girls: "Women's", boys: "Men's" },
    level: {
      title: "What matters most?",
      opts: [
        { v: "contender", label: "A national contender", sub: "Titles and final fours", ic: "Trophy" },
        { v: "d1", label: "Schools that also have D1 varsity soccer", ic: "School" },
        { v: "close", label: "Close to home", ic: "House" },
      ],
    },
    travel: {
      title: "How far from home?",
      opts: [
        { v: "local", label: "In my state", ic: "MapPin" },
        { v: "state", label: "In my NIRSA region", ic: "Map" },
        { v: "any", label: "Anywhere", ic: "Plane" },
      ],
    },
  },
  clubs: {
    key: "clubs", name: "youth soccer clubs", noun: "clubs", steps: STD, label: "Youth soccer clubs",
    level: {
      title: "What level are you looking for?",
      opts: [
        { v: "rec", label: "Recreational", sub: "Fun, local, no tryouts", ic: "Smile" },
        { v: "comp", label: "Competitive / travel", sub: "Tryouts, regional games", ic: "Trophy" },
        { v: "elite", label: "Elite", sub: "ECNL, MLS NEXT, GA, N1", ic: "Award" },
        { v: "top", label: "TOPSoccer", sub: "Players with special needs", ic: "HeartHandshake" },
        { v: "any", label: "Not sure yet", sub: "Show me the best clubs near me" },
      ],
    },
    travel: {
      title: "How far will you drive to practice?",
      opts: [
        { v: "local", label: "15 minutes", ic: "Timer" },
        { v: "state", label: "30 minutes", ic: "Car" },
        { v: "any", label: "Up to an hour", ic: "Route" },
      ],
    },
  },
};

/** The travel question a guide asks (null: it doesn't ask one). */
export const travelOf = (ui: GuideUi): Question | null => (ui.steps.includes("tr") ? ui.travel ?? TRAVEL : null);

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

/** College guides: high-school graduation years, with where the player is now. */
export const GRAD_YEARS: { y: number; sub: string }[] = [
  { y: SEASON_END, sub: "Senior year · Finalize your shortlist" },
  { y: SEASON_END + 1, sub: "Junior year: D1 coaches can call now" },
  { y: SEASON_END + 2, sub: "Sophomore year · Build a highlight reel" },
  { y: SEASON_END + 3, sub: "Freshman year · Explore programs" },
  { y: SEASON_END + 4, sub: "Eighth grade · Learn about college soccer" },
];

export const CA_PROVINCES: [string, string][] = [
  ["BC", "British Columbia"], ["AB", "Alberta"], ["SK", "Saskatchewan"], ["MB", "Manitoba"], ["ON", "Ontario"],
  ["QC", "Quebec"], ["NB", "New Brunswick"], ["NS", "Nova Scotia"], ["PE", "Prince Edward Island"], ["NL", "Newfoundland and Labrador"],
];

/** Parse and validate answers from the URL / API body, per the guide's own questions. Null when
 *  anything the guide asks is missing or invalid. */
export function parseAnswers(guideKey: string, q: Record<string, unknown>): Answers | null {
  const one = (k: string) => { const v = q[k]; return (Array.isArray(v) ? v[0] : v ?? "").toString().trim(); };
  const ui = GUIDES[guideKey];
  if (!ui) return null;
  const asks = (s: Step) => ui.steps.includes(s);
  const inOpts = (qq: { opts: Opt[] } | undefined, v: string) => !!qq?.opts.some((o) => o.v === v);

  const g = ui.fixedG ?? one("g");
  if (g !== "girls" && g !== "boys" && !(g === "both" && ui.gender?.both)) return null;

  let by = 0;
  if (asks("by")) {
    by = Number(one("by"));
    const ok = ui.age?.kind === "grad" ? GRAD_YEARS.some((x) => x.y === by) : BIRTH_YEARS.includes(by);
    if (!ok) return null;
  }

  const loc = one("loc").toUpperCase();
  if (ui.loc === "canada") {
    if (loc !== "US" && !CA_PROVINCES.some(([c]) => c === loc)) return null;
  } else if (!isZip(loc) && !isState(loc)) return null;

  const lvl = one("lvl");
  if (!inOpts(ui.level, lvl)) return null;

  const out: Answers = { g, by, loc, lvl, tr: "any" };
  const travel = travelOf(ui);
  if (travel) {
    const tr = one("tr") || "any";
    if (!inOpts(travel, tr)) return null;
    out.tr = tr as Travel;
  }
  if (asks("pr")) { const pr = one("pr"); if (!inOpts(ui.pr, pr)) return null; out.pr = pr; }
  if (asks("wh")) { const wh = one("wh"); if (!inOpts(ui.wh, wh)) return null; out.wh = wh; }
  return out;
}

/** The guide page the wizard was opened on ("/blog/<slug>", "/ecnl/girls/<club>", "/girls-academy/<club>",
 *  "/youth-tournaments/<slug>", ...), for "Back to the guide". */
export const FROM_RE = /^\/(?:blog|ecnl|girls-academy|youth-tournaments|mls-next|canada-college-soccer|hbcu-soccer|npl)\/[a-z0-9-]+(?:\/[a-z0-9-]+)?$/;

export function answersQuery(guideKey: string, a: Answers, from?: string): string {
  const ui = GUIDES[guideKey];
  const p = new URLSearchParams({ guide: guideKey });
  if (!ui?.fixedG) p.set("g", a.g);
  if (a.by) p.set("by", String(a.by));
  p.set("loc", a.loc);
  p.set("lvl", a.lvl);
  if (a.wh) p.set("wh", a.wh);
  if (a.pr) p.set("pr", a.pr);
  if (!ui || travelOf(ui)) p.set("tr", a.tr);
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
  /** Reasons, joined with " · " (each one is a line with an icon on the results card). */
  why: string;
  /** Short tags shown as pills (tournaments: type, level, ages). */
  chips?: string[];
  /** Second line under the name (college nickname). */
  sub?: string;
  /** Link text ("Read the academy guide", "Club website"); default from the URL (seeLabel). */
  cta?: string;
  /** Absolute URL of the club's page on MyGuestPlayers. */
  href: string;
  miles?: number;
  /** In another state, near the zip: listed under "Nearby, just over the border" ("Anywhere in my state"). */
  border?: boolean;
};

/** Headline for the top strip and the "Before we dive in" card (Neil 2026-12-24): "Find the right college"
 *  on college guides, "Find the right team" on every club / league / tournament guide. */
const COLLEGE_GUIDES = new Set(["college", "hbcu", "canada", "collegeclub"]);
export const bfHeadline = (guide: string) => `Find the right ${COLLEGE_GUIDES.has(guide) ? "college" : "team"}`;
/** Desktop wording (Neil 2026-12-24): "Find the right team for your player." Phones keep the short one. */
export const bfHeadlineLong = (guide: string) => `${bfHeadline(guide)} for your player.`;

export const BORDER_TITLE = "Nearby, just over the border";

export function initials(name: string): string {
  const w = name.replace(/\(.*?\)/g, "").split(/[\s-]+/).filter((x) => /^[A-Za-z0-9]/.test(x));
  if (w[0] && /^[A-Z0-9]{2,4}$/.test(w[0])) return w[0]; // NCFC, MVLA
  const out = w.map((x) => (/^[A-Z]{2,3}$/.test(x) ? x : x[0].toUpperCase())).join("");
  return (out || "?").slice(0, 3);
}

/** "See the club" / "See the tournament" / "See the program" link text for a match's page. */
export function seeLabel(href: string): string {
  if (/\/youth-tournaments\//.test(href)) return "See the tournament";
  if (/\/(hbcu-soccer|canada-college-soccer)\//.test(href) || /college|ncaa|nirsa/i.test(href)) return "See the program";
  if (/\/(ecnl|girls-academy|mls-next|npl)\//.test(href) || /soccer-near-me|youth-soccer-clubs|\/clubs\//.test(href)) return "See the club";
  return "See the guide";
}
