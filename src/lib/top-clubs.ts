// Top soccer clubs by state and region (Neil 2026-12-25), for myguestplayers.com/top-soccer-clubs.
// Built only from data we already have (no invented facts):
//   - the 12 national rankings tables (boys/girls U13-U19, src/data/rankings/national) and their team
//     pages (src/data/rankings/teams: city and league of each team),
//   - the club search index (src/lib/club-index.ts: club pages, crests, leagues, cities),
//   - official websites from the ECNL / GA / MLS NEXT profiles and the club listings,
//   - approved tryout listings.
// Ranking: most teams in the national rankings, then best team rank, then league level
// (MLS NEXT, ECNL, GA, N1, ECNL RL, other). Clubs with no ranked team follow, by league level, then A-Z.
import fs from "node:fs";
import path from "node:path";
import { AGES, GENDERS, ageLabel, genderLabel, type RankedTeam } from "@/lib/usys-rankings";
import { getClubIndex, norm, stateName, type ClubResult } from "@/lib/club-index";
import { US_STATE_CODES } from "@/lib/guest-community";
import { getClubs, getTryouts } from "@/lib/db";
import { parseEndDate } from "@/lib/listing-dates";
import type { Tryout } from "@/lib/types";
import { ecnlProfiles } from "@/data/ecnl-profiles";
import { gaProfiles } from "@/data/ga-profiles";
import { INDEP_CLUBS } from "@/data/mlsnext-independent";
import { CLUB_REGIONS, LOCAL_PICKS, MIN_REGION_CLUBS } from "@/data/top-club-regions";
import STATE_LISTS from "@/data/top-clubs-state-lists.json";

/** League levels, in ranking order. */
export const LEVELS = ["MLS NEXT", "ECNL", "GA", "N1", "ECNL RL", "GA Aspire", "Elite Academy", "EDP", "USYS NL"] as const;
export type Level = (typeof LEVELS)[number];
/** Levels that count as "top" for the tie-break; everything after ECNL RL is "other". */
const levelRank = (ls: Level[]) => Math.min(5, ...ls.map((l) => Math.min(LEVELS.indexOf(l), 5)));

export type TopClub = {
  key: string;
  name: string;
  state: string;
  city: string;
  leagues: Level[];
  /** Teams in the national rankings (all 12 tables). */
  ranked: number;
  boys: number;
  girls: number;
  /** Best national rank of any of its teams, and that team's table. */
  best: number | null;
  bestTable: string;
  crest: string;
  href: string;
  /** Upcoming tryout listing on MyGuestPlayers, when there is one. */
  tryout: string | null;
  website: string | null;
  region: string | null;
  localPick?: boolean;
  localNote?: string;
  /** From the state association / US Club Soccer member list (no ranking or league data). */
  listed?: boolean;
};

export type RegionTop = { slug: string; name: string; anchor: string; total: number; clubs: TopClub[] };
export type StateTop = {
  code: string;
  name: string;
  slug: string;
  /** Clubs with at least one ranked team. */
  rankedClubs: number;
  /** Ranked clubs + clubs with a league level but no ranked team. */
  totalClubs: number;
  clubs: TopClub[];
  regions: RegionTop[];
  /** Where the member-list clubs come from, when the state has any (state association, US Club Soccer). */
  listSources: { label: string; url: string }[];
};

/** Clubs shown per state section and per region subsection (keeps the one page light). */
export const STATE_ROWS = 10;
export const REGION_ROWS = 5;

const DATA = path.join(process.cwd(), "src", "data", "rankings");
export const stateSlug = (name: string) => norm(name).replace(/ /g, "-");
const FILLER = new Set(["fc", "sc", "cf", "soccer", "club", "futbol", "football", "youth", "the", "of", "and", "association", "academy", "inc"]);
const keyOf = (name: string, state: string) => {
  const words = norm(name).split(" ").filter((w) => w && !FILLER.has(w));
  return `${(words.length ? words : norm(name).split(" ")).join(" ")}|${state}`;
};
/** Name without trailing filler words ("Rebels Soccer Club" -> "rebels"); leading words stay ("FC Tulsa"). */
const trailKey = (name: string, state: string) => {
  const w = norm(name).split(" ").filter(Boolean);
  while (w.length > 1 && FILLER.has(w[w.length - 1])) w.pop();
  return `${w.join(" ")}|${state}`;
};
const cityKey = (c: string) => norm(c.replace(/\./g, ""));
const decode = (s: string) => s.replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"');
const tidyCity = (c: string) => {
  const t = decode(c).replace(/[.,\s]+$/, "").replace(/^\W+/, "").trim();
  if (!t) return "";
  return t === t.toLowerCase() || t === t.toUpperCase() ? t.toLowerCase().replace(/\b\w/g, (m) => m.toUpperCase()) : t;
};

function leagueFromTeam(leagueName: string | null | undefined, teamName: string): Level | null {
  const l = leagueName || "";
  if (/ECNL Regional/i.test(l)) return "ECNL RL";
  if (/^ECNL$/i.test(l)) return "ECNL";
  if (/National 1 League/i.test(l)) return "N1";
  if (/MLS NEXT/i.test(l)) return "MLS NEXT";
  if (/GA Aspire/i.test(l)) return "GA Aspire";
  if (/Girls Academy/i.test(l)) return "GA";
  if (/Elite Academy/i.test(l)) return "Elite Academy";
  const n = ` ${teamName} `;
  if (/ ECNL[ -]RL | ECRL /i.test(n)) return "ECNL RL";
  if (/ ECNL /i.test(n)) return "ECNL";
  if (/ MLS NEXT /i.test(n)) return "MLS NEXT";
  if (/ N1 | NPL /i.test(n)) return "N1";
  return null;
}

const INDEX_LEVEL: Record<string, Level> = { "MLS NEXT": "MLS NEXT", ECNL: "ECNL", GA: "GA", NPL: "N1", "ECNL RL": "ECNL RL", EDP: "EDP", "USYS NL": "USYS NL" };

type TeamRow = RankedTeam & { table: string; city: string; league: Level | null };

function loadTeams(): TeamRow[] {
  const out: TeamRow[] = [];
  for (const g of GENDERS) for (const a of AGES) {
    const table = `${g}-${a}`;
    const list: RankedTeam[] = JSON.parse(fs.readFileSync(path.join(DATA, "national", `${table}.json`), "utf8"));
    let detail: Record<string, { club?: string; leagueName?: string | null }> = {};
    try { detail = JSON.parse(fs.readFileSync(path.join(DATA, "teams", `${table}.json`), "utf8")); } catch { /* no detail file */ }
    for (const t of list) {
      if (!t.state || !t.club) continue;
      const d = detail[t.id];
      const m = d?.club ? / · (.+), ([A-Z]{2})$/.exec(d.club) : null;
      out.push({ ...t, table, city: m && m[2] === t.state ? tidyCity(m[1]) : "", league: leagueFromTeam(d?.leagueName, t.name) });
    }
  }
  return out;
}

const LEAGUE_WORD = /^(ECNL|ECRL|RL|MLS|NEXT|GA|N1|NPL|EA|EA2|Pre|Academy Division|[BG]\d{2,4}.*|U\d+|20\d\d.*|\(.*\))$/i;
/** Full club name for a truncated one ("Charlotte Soccer Aca..."): a full name of the same state that
 *  starts the same, else the words all its team names share. */
function fullName(club: string, state: string, teams: TeamRow[], fullNames: Map<string, number>): string {
  const prefix = club.replace(/(\.\.\.|…)$/, "").trim();
  const known = [...fullNames.entries()].filter(([k]) => k.startsWith(`${state}|${prefix}`)).sort((a, b) => b[1] - a[1] || a[0].length - b[0].length);
  if (known.length) return known[0][0].slice(3);
  const names = teams.map((t) => t.name.split(/\s+/));
  const common: string[] = [];
  for (let i = 0; names.length && i < names[0].length; i++) {
    const w = names[0][i];
    if (names.every((n) => n[i] === w)) common.push(w); else break;
  }
  while (common.length && LEAGUE_WORD.test(common[common.length - 1])) common.pop();
  const guess = common.join(" ");
  return guess.startsWith(prefix) ? guess : prefix;
}

function websites(db: { name: string; state: string; website?: string }[]): Map<string, string> {
  const m = new Map<string, string>();
  const add = (name: string, place: string, site?: string) => {
    const st = /,\s*([A-Z]{2})$/.exec(place || "")?.[1] || place;
    if (site && /^https?:\/\//.test(site)) { const k = keyOf(name, st); if (!m.has(k)) m.set(k, site); }
  };
  for (const side of ["girls", "boys"] as const) for (const c of ecnlProfiles(side)) add(c.n, c.l, c.site);
  for (const c of gaProfiles()) add(c.n, c.l, c.site);
  for (const c of INDEP_CLUBS) add(c.n, c.l, c.site);
  for (const c of db) add(c.name, US_STATE_CODES[c.state] || c.state, c.website);
  return m;
}

function regionOf(state: string, city: string): string | null {
  if (!city) return null;
  const k = cityKey(city);
  for (const r of CLUB_REGIONS[state] || []) if (r.cities.some((c) => cityKey(c) === k)) return r.slug;
  return null;
}

/** Same rule as isPastTryout in mgp-tryouts.ts (not imported: that file pulls in UI code). */
function isPastTryout(t: Tryout): boolean {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const end = parseEndDate(t.dates);
  if (end) return end < today;
  return Date.now() - new Date(t.createdAt).getTime() > 90 * 86400000;
}

const byRank = (a: TopClub, b: TopClub) =>
  b.ranked - a.ranked || (a.best ?? 1e9) - (b.best ?? 1e9) || levelRank(a.leagues) - levelRank(b.leagues) || a.name.localeCompare(b.name);
const byLevel = (a: TopClub, b: TopClub) => levelRank(a.leagues) - levelRank(b.leagues) || a.name.localeCompare(b.name);

export const tableLabel = (table: string) => {
  const [g, a] = table.split("-") as ["boys" | "girls", (typeof AGES)[number]];
  return `${genderLabel(g)} ${ageLabel(a)}`;
};

/** Every club we list (ranked, plus league clubs without a ranked team), not yet split by state. */
export async function buildTopClubs(): Promise<TopClub[]> {
  const [index, db, tryouts] = await Promise.all([
    getClubIndex().catch(() => [] as ClubResult[]),
    getClubs().catch(() => []),
    getTryouts().catch(() => []),
  ]);
  const teams = loadTeams();
  // MLS club academies (their club name, e.g. "FC Dallas") never fold into a youth club with a similar
  // name ("FC Dallas Youth"); other names that differ only in trailing words like "SC", "Soccer Club" or
  // "Association" are one club ("Triangle United" = "Triangle United Soccer Association").
  const proNames = new Set(index.filter((c) => c.tier === 0 && c.alt).map((c) => `${norm(c.alt!)}|${c.state}`));
  proNames.add("los angeles football club|CA"); // LAFC's full name; not the same club as Los Angeles SC
  const groupKey = (name: string, state: string) => (proNames.has(`${norm(name)}|${state}`) ? `pro:${norm(name)}|${state}` : trailKey(name, state));

  // 1. Team -> club (fix truncated names), grouped by club + state.
  const fullNames = new Map<string, number>();
  for (const t of teams) if (!/(\.\.\.|…)$/.test(t.club)) fullNames.set(`${t.state}|${t.club}`, (fullNames.get(`${t.state}|${t.club}`) || 0) + 1);
  const truncated = new Map<string, TeamRow[]>();
  for (const t of teams) if (/(\.\.\.|…)$/.test(t.club)) { const k = `${t.state}|${t.club}`; truncated.set(k, [...(truncated.get(k) || []), t]); }
  const resolved = new Map<string, string>();
  for (const [k, ts] of truncated) resolved.set(k, fullName(ts[0].club, ts[0].state, ts, fullNames));
  // Some names are cut at 20 characters with no dots ("Arkansas Rising Socc"): when all its team names
  // carry a longer name that starts the same, use that.
  const cut = new Map<string, TeamRow[]>();
  for (const t of teams) if (t.club.length === 20 && !/(\.\.\.|…)$/.test(t.club)) { const k = `${t.state}|${t.club}`; cut.set(k, [...(cut.get(k) || []), t]); }
  for (const [k, ts] of cut) {
    const guess = fullName(`${ts[0].club}...`, ts[0].state, ts, new Map());
    if (guess.length > ts[0].club.length && guess.startsWith(ts[0].club)) {
      resolved.set(k, guess);
    }
  }

  type Acc = { name: string; state: string; teams: TeamRow[]; names: Map<string, number> };
  const groups = new Map<string, Acc>();
  for (const t of teams) {
    const name = resolved.get(`${t.state}|${t.club}`) || t.club;
    const k = groupKey(name, t.state);
    const g: Acc = groups.get(k) || { name, state: t.state, teams: [], names: new Map<string, number>() };
    g.teams.push(t);
    g.names.set(name, (g.names.get(name) || 0) + 1);
    groups.set(k, g);
  }

  // 2. Club index lookups (club page, crest, leagues, city) and websites / tryouts.
  // Exact names first (MLS academies are matched only this way, by their club name), then the
  // club search's looser key (name without "FC", "SC", "Youth" ...) for every other club.
  const exact = new Map<string, ClubResult>();
  const loose = new Map<string, ClubResult>();
  for (const c of index) {
    if (c.country !== "United States" || !c.state) continue;
    for (const n of [c.name, c.alt].filter(Boolean) as string[]) {
      const e = `${norm(n)}|${c.state}`;
      if (!exact.has(e)) exact.set(e, c);
      if (c.tier === 0) continue;
      const k = keyOf(n, c.state);
      if (!loose.has(k)) loose.set(k, c);
    }
  }
  const sites = websites(db.map((c) => ({ name: c.name, state: c.state, website: c.website })));
  const tryoutBy = new Map<string, string>();
  for (const t of tryouts) {
    if (isPastTryout(t) || !t.clubName) continue;
    const st = US_STATE_CODES[t.state] || t.state;
    const k = keyOf(t.clubName, st);
    if (!tryoutBy.has(k)) tryoutBy.set(k, `/tryouts/${t.slug}`);
  }
  const most = <T,>(xs: T[]) => {
    const c = new Map<T, number>();
    for (const x of xs) c.set(x, (c.get(x) || 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  };

  const clubs: TopClub[] = [];
  const used = new Set<string>();
  for (const [gk, g] of groups) {
    const name = [...g.names.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || g.name;
    const k = keyOf(name, g.state);
    const ix = exact.get(`${norm(name)}|${g.state}`) || (gk.startsWith("pro:") ? undefined : loose.get(k));
    if (ix) used.add(ix.key);
    const leagues = new Set<Level>();
    for (const t of g.teams) if (t.league) leagues.add(t.league);
    for (const l of ix?.leagues || []) if (INDEX_LEVEL[l]) leagues.add(INDEX_LEVEL[l]);
    const best = g.teams.reduce((b, t) => (t.rank < b.rank ? t : b), g.teams[0]);
    const city = most(g.teams.map((t) => t.city).filter(Boolean)) || ix?.city || "";
    clubs.push({
      key: gk, name, state: g.state, city,
      leagues: LEVELS.filter((l) => leagues.has(l)),
      ranked: g.teams.length,
      boys: g.teams.filter((t) => t.table.startsWith("boys")).length,
      girls: g.teams.filter((t) => t.table.startsWith("girls")).length,
      best: best.rank, bestTable: best.table,
      crest: ix?.crest || most(g.teams.map((t) => t.logo).filter(Boolean) as string[]) || "",
      href: ix?.href || `/clubs?q=${encodeURIComponent(name)}&state=${g.state}`,
      tryout: tryoutBy.get(k) || null,
      website: sites.get(k) || null,
      region: regionOf(g.state, city),
    });
  }
  // 3. Clubs with a league level but no ranked team.
  for (const c of index) {
    if (used.has(c.key) || c.country !== "United States" || !c.state) continue;
    const k = keyOf(c.name, c.state);
    if (groups.has(groupKey(c.name, c.state))) continue;
    const leagues = LEVELS.filter((l) => c.leagues.some((x) => INDEX_LEVEL[x] === l));
    if (!leagues.length || levelRank(leagues) > 4) continue;
    used.add(c.key);
    clubs.push({
      key: groupKey(c.name, c.state), name: c.name, state: c.state, city: c.city, leagues, ranked: 0, boys: 0, girls: 0, best: null, bestTable: "",
      crest: c.crest, href: c.href, tryout: tryoutBy.get(k) || null, website: sites.get(k) || null, region: regionOf(c.state, c.city),
    });
  }

  return clubs;
}

/** States with fewer clubs than this in the rankings / league data are filled from the state's member club list. */
export const FILL_TO = 10;
type StateList = { sources: { label: string; url: string }[]; clubs: { n: string; c?: string; v?: string[]; w?: string }[] };
const LIST_LEVEL: Record<string, Level> = { "MLS NEXT": "MLS NEXT", ECNL: "ECNL", "ECNL RL": "ECNL RL", GA: "GA", "National 1 League": "N1", "Elite Academy": "Elite Academy" };
/** Member-list clubs of a state not already listed, league clubs first, then competitive, then with a website, then A-Z. */
function listClubs(code: string, have: TopClub[]): { clubs: TopClub[]; sources: StateList["sources"] } {
  const l = (STATE_LISTS as unknown as { states: Record<string, StateList> }).states[code];
  if (!l) return { clubs: [], sources: [] };
  const seen = new Set(have.flatMap((c) => [keyOf(c.name, code), trailKey(c.name, code), c.key]));
  const out: TopClub[] = [];
  for (const c of l.clubs) {
    const name = decode(c.n).trim();
    if (!name || seen.has(keyOf(name, code)) || seen.has(trailKey(name, code))) continue;
    seen.add(keyOf(name, code));
    const site = c.w && /^https?:\/\//.test(c.w) ? c.w : null;
    out.push({
      key: `list:${trailKey(name, code)}`, name, state: code, city: tidyCity(c.c?.split(",")[0] || ""),
      leagues: LEVELS.filter((lv) => (c.v || []).some((v) => LIST_LEVEL[v] === lv)), ranked: 0, boys: 0, girls: 0, best: null, bestTable: "",
      crest: "", href: site || `/clubs?q=${encodeURIComponent(name)}&state=${code}`, tryout: null, website: site, region: null, listed: true,
    });
  }
  const comp = (c: TopClub) => (l.clubs.find((x) => decode(x.n).trim() === c.name)?.v || []).includes("Competitive");
  out.sort((a, b) => levelRank(a.leagues) - levelRank(b.leagues) || Number(comp(b)) - Number(comp(a)) || Number(!!b.website) - Number(!!a.website) || a.name.localeCompare(b.name));
  return { clubs: out, sources: l.sources };
}

/** Every state (50 + DC), with its ranked clubs and region lists. The state PDFs
 *  (scripts/build-state-club-guides.mts) ask for longer lists than the page shows. */
export async function getTopClubsByState(opts: { stateRows?: number; regionRows?: number } = {}): Promise<StateTop[]> {
  const stateRows = opts.stateRows ?? STATE_ROWS;
  const regionRows = opts.regionRows ?? REGION_ROWS;
  const clubs = await buildTopClubs();
  const out: StateTop[] = [];
  for (const [stName, code] of Object.entries(US_STATE_CODES)) {
    const all = clubs.filter((c) => c.state === code);
    const pickCfg = LOCAL_PICKS[code];
    let pick: TopClub | null = null;
    let rest = all;
    if (pickCfg) {
      const pk = keyOf(pickCfg.match, code);
      const found = all.find((c) => c.key === pk);
      rest = all.filter((c) => c.key !== pk);
      pick = {
        ...(found || { key: pk, state: code, leagues: [], ranked: 0, boys: 0, girls: 0, best: null, bestTable: "", crest: "", href: `/clubs?q=${encodeURIComponent(pickCfg.name)}&state=${code}`, tryout: null, website: null }),
        name: pickCfg.name, city: pickCfg.city, region: pickCfg.region, localPick: true, localNote: pickCfg.note,
      } as TopClub;
    }
    const ranked = rest.filter((c) => c.ranked > 0).sort(byRank);
    const unranked = rest.filter((c) => c.ranked === 0).sort(byLevel);
    const ordered = [...(pick ? [pick] : []), ...ranked, ...unranked];
    // Few clubs in the rankings / league data: add the state's member-list clubs after them (Neil 2026-12-25:
    // every state guide lists real clubs in that state).
    const fill = ordered.length < FILL_TO ? listClubs(code, ordered) : { clubs: [], sources: [] };
    ordered.push(...fill.clubs);
    const regions: RegionTop[] = [];
    for (const r of CLUB_REGIONS[code] || []) {
      const inR = ordered.filter((c) => c.region === r.slug);
      // The local pick's region always shows (Neil: IDF first in the Triangle list).
      if (inR.length < MIN_REGION_CLUBS && !(pick && pick.region === r.slug)) continue;
      regions.push({ slug: r.slug, name: r.name, anchor: `${stateSlug(stName)}-${r.slug}`, total: inR.length, clubs: inR.slice(0, regionRows) });
    }
    out.push({
      code, name: stName, slug: stateSlug(stName),
      rankedClubs: ranked.length + (pick && pick.ranked > 0 ? 1 : 0),
      totalClubs: ordered.length,
      clubs: ordered.slice(0, stateRows),
      regions,
      listSources: fill.clubs.length ? fill.sources : [],
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** A 1-2 sentence note for the top 3 of a list, from data only. */
export function clubNote(c: TopClub, leader: boolean, where: string): string {
  if (c.localPick) return c.localNote || "";
  if (!c.ranked) return "";
  const teams = `${c.ranked} ${c.ranked === 1 ? "team" : "teams"} in the national rankings (${c.boys} boys, ${c.girls} girls)`;
  const lead = leader ? `${c.name} has the most ranked teams in ${where}: ${teams}.` : `${c.name} has ${teams}.`;
  return `${lead} Its top-ranked team is No. ${c.best} in ${tableLabel(c.bestTable)}.`;
}

export { stateName };
