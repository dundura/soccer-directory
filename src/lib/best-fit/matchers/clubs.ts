// Best fit: every youth soccer club by state (branch feat/all-clubs-by-state, src/data/state-clubs/*.json).
// Those pages live on Soccer Near Me (/youth-soccer-clubs/<state>), so the wizard there sends people
// to https://myguestplayers.com/best-fit (see docs/best-fit-wizard.md). Pure: the clubs are passed in
// (the visitor's state file, plus neighbours for "up to an hour"), so this compiles before the merge.
import { candAt, roundMiles, stateName, type Origin } from "../near";
import { uAge, type Answers, type Match } from "../shared";

export type StateClubIn = { n: string; c: string; l: string; v: string[]; g: string; s: string; w?: string; a?: string; x?: string; r?: number; state: string };

const ELITE = ["MLS NEXT", "MLS NEXT Academy", "ECNL", "ECNL RL", "GA", "GA Aspire", "National 1 League", "Elite Academy", "EDP"];
const GOV: Record<string, string> = { Y: "US Youth Soccer", C: "US Club Soccer", YC: "US Youth Soccer + US Club Soccer" };

function levelOk(c: StateClubIn, lvl: string): boolean | null {
  if (!c.v.length) return null; // unknown: keep, tagged "Level: ask the club"
  if (lvl === "rec") return c.v.includes("Recreational") || c.v.includes("AYSO");
  if (lvl === "comp") return c.v.includes("Competitive");
  if (lvl === "elite") return c.v.some((v) => ELITE.includes(v));
  if (lvl === "top") return c.v.includes("TOPSoccer");
  return true;
}

function ageOk(c: StateClubIn, u: number): boolean {
  if (!c.a || !u) return true;
  const n = [...c.a.matchAll(/\d{1,2}/g)].map((m) => Number(m[0]));
  return !n.length || (u >= Math.min(...n) - 1 && u <= Math.max(...n));
}

function genderOk(c: StateClubIn, g: Answers["g"]): boolean {
  if (!c.x) return true;
  return g === "girls" ? /girl|female|women/i.test(c.x) : /boy|male|men/i.test(c.x);
}

export function clubMatches(clubs: StateClubIn[], a: Answers, o: Origin): { matches: Match[]; notes: string[] } {
  const u = a.by ? uAge(a.by) : 0;
  const max = a.tr === "local" ? 10 : a.tr === "state" ? 25 : 50;
  const rows = clubs.filter((c) => genderOk(c, a.g) && ageOk(c, u) && levelOk(c, a.lvl) !== false);
  const cands = rows.map((c) => candAt(c, (levelOk(c, a.lvl) ? 0 : 30) - (c.r ?? 0) * 2, `${c.c}, ${c.state}`, o));
  const near = (d: number | null, inState: boolean) => (o.byState ? inState : d !== null && d <= max);
  const inside = cands.filter((c) => near(c.d, c.inState)).sort((x, y) => x.rank + (x.d ?? 60) / 2 - (y.rank + (y.d ?? 60) / 2));
  const outside = cands.filter((c) => !near(c.d, c.inState) && c.d !== null).sort((x, y) => (x.d ?? 0) - (y.d ?? 0));
  const notes = o.byState ? [`Add your zip code to see the clubs closest to home in ${stateName(o.state)}.`] : [];
  const matches = [...inside, ...outside].slice(0, 10).map((c) => {
    const p = c.item;
    const why = [p.v.length ? "" : "Level: ask the club", p.a ? `Ages ${p.a}` : "", GOV[p.g] ?? "", p.r ? `${p.r} team${p.r === 1 ? "" : "s"} ranked on Soccer Near Me` : ""].filter(Boolean).join(" · ");
    return { name: p.n, logo: p.l, place: `${p.c}, ${p.state}`, level: c.d !== null && !o.byState ? `${Math.round(c.d)} mi` : "", chips: p.v.slice(0, 4), cta: p.w ? "Club website" : "See the clubs", why, href: p.w ?? `https://www.soccer-near-me.com/youth-soccer-clubs/${stateName(p.state).toLowerCase().replace(/[^a-z]+/g, "-")}`, miles: roundMiles(c.d) };
  });
  return { matches, notes };
}
