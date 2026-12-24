// Club search on MyGuestPlayers (Neil 2026-12-24): ONE search, built from the club pages that already
// exist, and every result opens the page where that club already lives (no second copy of any page):
//   ECNL girls/boys profiles        myguestplayers.com/ecnl/<side>/<slug>
//   Independent MLS NEXT academies  myguestplayers.com/mls-next/<slug>
//   Girls Academy clubs             myguestplayers.com/girls-academy/<slug>
//   MLS academy guides              myguestplayers.com/blog/<club>-academy-guest-play-2026-27
//   World academy guides            myguestplayers.com/blog/<club>-academy-guide-2026-27
//   Soccer Near Me club listings    soccer-near-me.com/clubs/<slug> (clubs table, approved)
//   Every club by state (import)    soccer-near-me.com/youth-soccer-clubs/<state>#club-<slug>
// The state import (src/data/state-clubs/*.json) is read only when that folder exists, so the search
// picks it up by itself once that branch is merged. The same club from several sources is one result
// (matched by name + state); its first page in the list above is the one the result opens.
import fs from "node:fs";
import path from "node:path";
import { unstable_cache } from "next/cache";
import { ECNL_LABEL, ecnlOtherSide, ecnlPlace, ecnlProfilePath, ecnlProfiles, ecnlState } from "@/data/ecnl-profiles";
import { GA_LABEL, gaCrest, gaProfilePath, gaProfiles } from "@/data/ga-profiles";
import { INDEP_CLUBS, indepCrest, indepProfilePath } from "@/data/mlsnext-independent";
import { MLS_ACADEMIES } from "@/data/mls-academies";
import { WORLD_ACADEMIES, worldCrest } from "@/data/world-academies";
import { US_STATE_CODES } from "@/lib/guest-community";
import { getClubs } from "@/lib/db";

const SNM = "https://www.soccer-near-me.com";

import { CLUB_LEAGUES, LEAGUE_SLUG, type ClubLeague } from "@/lib/club-leagues";
export { CLUB_LEAGUES, LEAGUE_SLUG, LEAGUE_NAME, type ClubLeague } from "@/lib/club-leagues";

export type ClubLink = { label: string; href: string };
export type ClubResult = {
  key: string;
  name: string;
  city: string;
  /** US postal code, a Canadian province code, or "" outside the US/Canada. */
  state: string;
  country: string;
  leagues: ClubLeague[];
  crest: string;
  /** The page the result opens. */
  href: string;
  /** Every club page we have for it (the first one is href). */
  pages: ClubLink[];
  /** Lower = shown first when nothing is typed. */
  tier: number;
  alt?: string;
};

const CODE_TO_STATE: Record<string, string> = Object.fromEntries(Object.entries(US_STATE_CODES).map(([n, c]) => [c, n]));
export const stateName = (code: string) => CODE_TO_STATE[code] || code;
const toCode = (v: string) => {
  const t = (v || "").trim();
  if (CODE_TO_STATE[t.toUpperCase()]) return t.toUpperCase();
  const byName = Object.keys(US_STATE_CODES).find((n) => n.toLowerCase() === t.toLowerCase());
  return byName ? US_STATE_CODES[byName] : "";
};

export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const FILLER = new Set(["fc", "sc", "cf", "soccer", "club", "futbol", "football", "youth", "the", "of", "and", "association", "academy", "inc"]);
/** Same club across sources: name without filler words + state ("Michigan Hawks" MI). */
const clubKey = (name: string, state: string) => {
  const words = norm(name).split(" ").filter((w) => w && !FILLER.has(w));
  return `${(words.length ? words : norm(name).split(" ")).join(" ")}|${state}`;
};
const splitPlace = (l: string) => {
  const m = /^(.*),\s*([A-Z]{2})$/.exec(l || "");
  return m ? { city: m[1].trim(), state: m[2] } : { city: "", state: "" };
};

// MLS academy homes (training ground city), for the state filter and the card's place line.
const MLS_PLACE: Record<string, [string, string, string?]> = {
  "real-salt-lake": ["Herriman", "UT"], "philadelphia-union": ["Chester", "PA"], "atlanta-united": ["Marietta", "GA"],
  "orlando-city": ["Orlando", "FL"], "inter-miami": ["Fort Lauderdale", "FL"], "la-galaxy": ["Carson", "CA"],
  "fc-dallas": ["Frisco", "TX"], "columbus-crew": ["Columbus", "OH"], nycfc: ["Orangeburg", "NY"],
  "fc-cincinnati": ["Milford", "OH"], "cf-montreal": ["Montréal", "QC", "Canada"], "new-york-red-bulls": ["Whippany", "NJ"],
  "chicago-fire": ["Chicago", "IL"], "toronto-fc": ["Toronto", "ON", "Canada"], "st-louis-city": ["St. Louis", "MO"],
  "sporting-kc": ["Kansas City", "KS"], "vancouver-whitecaps": ["Vancouver", "BC", "Canada"], "charlotte-fc": ["Charlotte", "NC"],
  "colorado-rapids": ["Commerce City", "CO"], "dc-united": ["Leesburg", "VA"], "nashville-sc": ["Nashville", "TN"],
  lafc: ["Los Angeles", "CA"], "houston-dynamo": ["Houston", "TX"], "san-jose-earthquakes": ["San Jose", "CA"],
  "new-england-revolution": ["Foxborough", "MA"], "seattle-sounders": ["Tukwila", "WA"], "austin-fc": ["Austin", "TX"],
  "minnesota-united": ["Blaine", "MN"], "portland-timbers": ["Beaverton", "OR"], "san-diego-fc": ["San Diego", "CA"],
};

/** Soccer Near Me level / league text -> chip. */
function leaguesFromText(...texts: (string | undefined)[]): ClubLeague[] {
  const out = new Set<ClubLeague>();
  for (const raw of texts) {
    const t = (raw || "").toLowerCase();
    if (!t) continue;
    if (/ecnl regional|ecrl|ecnl rl/.test(t)) out.add("ECNL RL");
    else if (/\becnl\b/.test(t)) out.add("ECNL");
    if (/mls next/.test(t)) out.add("MLS NEXT");
    if (/girls academy|^ga\b|ga aspire/.test(t)) out.add("GA");
    if (/\bnpl\b/.test(t) && !/national premier soccer league/.test(t)) out.add("NPL");
    if (/\bedp\b/.test(t)) out.add("EDP");
    if (/usys national league|national league/.test(t)) out.add("USYS NL");
    if (/recreational|grassroots|^rec\b/.test(t)) out.add("Rec");
  }
  return [...out];
}

type Draft = Omit<ClubResult, "href" | "pages"> & { pages: ClubLink[] };

function staticClubs(): Draft[] {
  const out: Draft[] = [];
  // ECNL: one result per club, with its girls and/or boys page.
  const seen = new Set<string>();
  for (const side of ["girls", "boys"] as const) {
    for (const c of ecnlProfiles(side)) {
      const id = `${side}:${c.slug}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const pages: ClubLink[] = [{ label: ECNL_LABEL[side], href: ecnlProfilePath(side, c.slug) }];
      const other = ecnlOtherSide(side, c.slug);
      if (other) {
        seen.add(`${other.side}:${other.club.slug}`);
        pages.push({ label: ECNL_LABEL[other.side], href: ecnlProfilePath(other.side, other.club.slug) });
      }
      const { city } = splitPlace(ecnlPlace(c));
      const g = [c.g, other?.club.g].filter(Boolean) as string[];
      for (const guide of g) pages.push({ label: "Guest play guide", href: `/blog/${guide}` });
      out.push({ key: "", name: c.n, city, state: ecnlState(c), country: "United States", leagues: c.rl || other?.club.rl ? ["ECNL", "ECNL RL"] : ["ECNL"], crest: "", pages, tier: 1 });
    }
  }
  for (const c of INDEP_CLUBS) {
    const { city, state } = splitPlace(c.l);
    const pages: ClubLink[] = [{ label: "MLS NEXT profile", href: indepProfilePath(c.slug) }];
    if (c.g) pages.push({ label: "Guest play guide", href: `/blog/${c.g}` });
    out.push({ key: "", name: c.n, alt: c.alt, city, state: state || toCode(c.st), country: "United States", leagues: ["MLS NEXT"], crest: indepCrest(c.slug) || "", pages, tier: 1 });
  }
  for (const c of gaProfiles()) {
    const { city, state } = splitPlace(c.l);
    const pages: ClubLink[] = [{ label: `${GA_LABEL} profile`, href: gaProfilePath(c.slug) }];
    for (const e of c.ecnl) pages.push({ label: ECNL_LABEL[e.side], href: ecnlProfilePath(e.side, e.slug) });
    if (c.g) pages.push({ label: "Guest play guide", href: `/blog/${c.g}` });
    out.push({ key: "", name: c.n, city, state, country: "United States", leagues: c.ecnl.length ? ["GA", "ECNL"] : ["GA"], crest: gaCrest(c.slug), pages, tier: 1 });
  }
  for (const a of MLS_ACADEMIES) {
    const [city, st, country] = MLS_PLACE[a.club] ?? ["", ""];
    out.push({ key: "", name: `${a.name} Academy`, alt: a.name, city, state: st, country: country || "United States", leagues: ["MLS NEXT"], crest: a.crest, pages: [{ label: "MLS academy guide", href: `/blog/${a.slug}` }], tier: 0 });
  }
  for (const w of WORLD_ACADEMIES) {
    if (w.us) continue; // the MLS academies are above
    out.push({ key: "", name: w.n, alt: w.alt, city: w.city, state: "", country: w.country, leagues: ["International"], crest: worldCrest(w), pages: [{ label: "Academy guide", href: `/blog/${w.slug}` }], tier: 3 });
  }
  return out;
}

/** The unmerged "every club by state" import, when its data folder exists in this build. */
function stateImportClubs(): Draft[] {
  const dir = path.join(process.cwd(), "src/data/state-clubs");
  if (!fs.existsSync(dir)) return [];
  const out: Draft[] = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    try {
      const d = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as {
        state: string; slug: string; clubs: { n: string; c: string; l: string; v: string[]; s: string; p?: string; w?: string }[];
      };
      for (const c of d.clubs) {
        const pages: ClubLink[] = [];
        if (c.p) pages.push({ label: "Soccer Near Me profile", href: `${SNM}/clubs/${c.p}` });
        pages.push({ label: `${stateName(d.state)} club list`, href: `${SNM}/youth-soccer-clubs/${d.slug}#club-${c.s}` });
        const lg = leaguesFromText(...c.v.map((v) => (v === "Recreational" ? "rec" : v)));
        out.push({ key: "", name: c.n, city: c.c, state: d.state, country: "United States", leagues: lg, crest: c.l || "", pages, tier: 4 });
      }
    } catch { /* a bad file only drops that state */ }
  }
  return out;
}

const dbClubs = unstable_cache(
  async () => {
    const rows = await getClubs();
    return rows.map((r) => ({ slug: r.slug, name: (r.name || "").trim(), city: (r.city || "").trim(), state: r.state || "", country: r.country || "", level: r.level || "", league: r.league || "", logo: r.logo || "" }));
  },
  ["club-search-db-clubs"],
  { revalidate: 3600 },
);

function merge(drafts: Draft[]): ClubResult[] {
  const byKey = new Map<string, Draft>();
  const order: Draft[] = [];
  for (const d of drafts) {
    // MLS and world academies are pro academies: never folded into a youth club of a similar name
    // (FC Dallas Academy vs FC Dallas Youth).
    const pro = d.tier === 0 || d.leagues.includes("International");
    const k = (pro ? "pro:" : "") + clubKey(d.name, d.state || d.country);
    const hit = byKey.get(k) || (d.alt && !pro ? byKey.get(clubKey(d.alt, d.state || d.country)) : undefined);
    if (!hit) {
      const nd = { ...d, key: k, pages: [...d.pages] };
      byKey.set(k, nd);
      if (d.alt && !pro) byKey.set(clubKey(d.alt, d.state || d.country), nd);
      order.push(nd);
      continue;
    }
    for (const p of d.pages) if (!hit.pages.some((x) => x.href === p.href)) hit.pages.push(p);
    for (const l of d.leagues) if (!hit.leagues.includes(l)) hit.leagues.push(l);
    if (!hit.crest && d.crest) hit.crest = d.crest;
    if (!hit.city && d.city) hit.city = d.city;
    hit.tier = Math.min(hit.tier, d.tier);
  }
  return order.map((d) => {
    const leagues = CLUB_LEAGUES.filter((l) => d.leagues.includes(l));
    // Guides go after the club's profile pages; the result opens the first profile page.
    const pages = [...d.pages.filter((p) => p.label !== "Guest play guide"), ...d.pages.filter((p) => p.label === "Guest play guide")];
    return { ...d, leagues, pages, href: pages[0].href };
  });
}

let memo: { at: number; rows: ClubResult[] } | null = null;
/** Every searchable club, built once per server instance (DB listings refresh hourly). */
export async function getClubIndex(): Promise<ClubResult[]> {
  if (memo && Date.now() - memo.at < 3600_000) return memo.rows;
  const db = await dbClubs().catch(() => []);
  const dbDrafts: Draft[] = db.map((c) => {
    const state = toCode(c.state);
    const us = !c.country || /united states|usa/i.test(c.country);
    return {
      key: "", name: c.name, city: c.city.replace(/,?\s+[A-Z]{2}$/, ""), state, country: us ? "United States" : c.country,
      leagues: leaguesFromText(c.level, c.league), crest: c.logo, pages: [{ label: "Soccer Near Me profile", href: `${SNM}/clubs/${c.slug}` }], tier: 2,
    };
  });
  const rows = merge([...staticClubs(), ...dbDrafts, ...stateImportClubs()]);
  memo = { at: Date.now(), rows };
  return rows;
}

export type ClubQuery = { q?: string; state?: string; city?: string; league?: string; page?: number };
export const PAGE_SIZE = 24;

/** Server-side filter + rank + page. state is a postal code (or "CAN" / "INTL"). */
export async function searchClubs(query: ClubQuery) {
  const all = await getClubIndex();
  const q = norm(query.q || "");
  const city = norm(query.city || "");
  const st = (query.state || "").toUpperCase();
  const league = CLUB_LEAGUES.find((l) => LEAGUE_SLUG[l] === query.league);
  const inState = (c: ClubResult) =>
    !st ? true : st === "CAN" ? c.country === "Canada" : st === "INTL" ? c.country !== "United States" && c.country !== "Canada" : c.state === st && c.country === "United States";
  const base = all.filter((c) => inState(c) && (!city || norm(c.city).includes(city)));
  // Chip counts follow the other filters, so a chip never leads to an empty page.
  const counts = Object.fromEntries(CLUB_LEAGUES.map((l) => [l, base.filter((c) => c.leagues.includes(l)).length])) as Record<ClubLeague, number>;
  let rows = league ? base.filter((c) => c.leagues.includes(league)) : base;
  if (q) {
    const words = q.split(" ");
    const scored = rows.map((c) => {
      const name = norm(`${c.name} ${c.alt || ""}`);
      const hay = `${name} ${norm(c.city)} ${norm(stateName(c.state))} ${c.state.toLowerCase()} ${norm(c.country)}`;
      if (!words.every((w) => hay.split(" ").some((h) => h.startsWith(w)) || hay.includes(w))) return null;
      const s = name.startsWith(q) ? 0 : name.includes(q) ? 1 : words.every((w) => name.includes(w)) ? 2 : 3;
      return { c, s };
    }).filter(Boolean) as { c: ClubResult; s: number }[];
    // Name matches first; among them our guide/profile clubs (lower tier) lead, then the best match.
    const band = (x: { s: number }) => (x.s <= 2 ? 0 : 1);
    rows = scored.sort((a, b) => band(a) - band(b) || a.c.tier - b.c.tier || a.s - b.s || a.c.name.localeCompare(b.c.name)).map((x) => x.c);
  } else {
    rows = [...rows].sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name));
  }
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, query.page || 1), pages);
  return { total: rows.length, page, pages, rows: rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), counts, league: league ?? null, allCount: all.length };
}

/** States (and Canada / International) that have at least one club, for the state picker. */
export async function clubStates(): Promise<[string, string][]> {
  const all = await getClubIndex();
  const codes = [...new Set(all.filter((c) => c.country === "United States" && c.state).map((c) => c.state))].sort((a, b) => stateName(a).localeCompare(stateName(b)));
  const out: [string, string][] = codes.map((c) => [c, stateName(c)]);
  if (all.some((c) => c.country === "Canada")) out.push(["CAN", "Canada"]);
  if (all.some((c) => c.country !== "United States" && c.country !== "Canada")) out.push(["INTL", "Outside US & Canada"]);
  return out;
}

/** The Soccer Near Me "every club in <state>" page, when the state import is in this build. */
export function stateListPage(code: string): string | null {
  const f = path.join(process.cwd(), "src/data/state-clubs", `${code.toLowerCase()}.json`);
  if (!CODE_TO_STATE[code] || !fs.existsSync(f)) return null;
  return `${SNM}/youth-soccer-clubs/${norm(stateName(code)).replace(/ /g, "-")}`;
}
