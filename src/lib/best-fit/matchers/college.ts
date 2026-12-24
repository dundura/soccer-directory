// Best fit: college soccer (5 MyGuestPlayers posts). School-by-school data exists for NCAA D1 only
// (src/data/best-fit/college-d1.json: 350 schools, 211 men's + 349 women's programs, from the 151
// research CSVs, same list as the D1 programs post). Other levels get a "your level, explained" note
// and the D1 programs nearby. Add D2/D3/NAIA/JUCO lists here when they exist.
import d1 from "@/data/best-fit/college-d1.json";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { candAt, distanceWhy, pick, roundMiles, type Origin } from "../near";
import type { Answers, Match } from "../shared";

type D1 = { n: string; nick: string; l: string; type: string; m?: string; w?: string };
const LIST = d1 as D1[];
const D1_POST = `${MGP_ORIGIN}/blog/ncaa-d1-soccer-programs-list-2026-27`;
const LEVELS_POST = `${MGP_ORIGIN}/blog/d1-vs-d2-vs-d3-vs-naia-vs-juco-soccer-2026-27`;

const POWER = new Set(["ACC", "Big Ten", "SEC", "Big 12", "Big East"]);
const ACADEMIC = new Set(["Ivy League", "Patriot"]);

/** What each non-D1 level means (from the 151 facts.csv). */
const LEVEL_NOTE: Record<string, string> = {
  d2: "NCAA D2: up to 9 scholarships per men's team and 9.9 per women's team, usually split as partial aid. Coaches can call and text any time.",
  d3: "NCAA D3: no athletic scholarships; aid comes from academics and need. No limit on coach calls, no dead periods.",
  naia: "NAIA: up to 12 scholarships per team (partial aid is common). Coaches can contact players any time in high school.",
  juco: "Junior college (NJCAA): two years, then transfer. D1 junior colleges can give full scholarships; D2 covers tuition, fees and books; D3 gives no athletic aid.",
  any: "Not sure yet? D1 is the top level, D2 and NAIA give partial scholarships, D3 gives academic aid only, and junior college is a two-year path.",
};

export function collegeMatches(a: Answers, o: Origin): { matches: Match[]; notes: string[] } {
  const side = a.g === "boys" ? "m" : "w";
  const notes: string[] = [];
  if (a.lvl !== "d1") {
    notes.push(LEVEL_NOTE[a.lvl] ?? LEVEL_NOTE.any);
    notes.push("Our school-by-school list covers NCAA D1, so here are the D1 programs that fit your other answers. Each one is worth a look.");
  }
  if (a.by === 2027 || a.by === 2028) notes.push("D1 coaches can call, text and make offers now (from June 15 after sophomore year), and visits start Aug 1 before junior year.");
  else if (a.by) notes.push("D1 coaches can't contact your player until June 15 after sophomore year, but you can email them any time.");

  const rankOf = (p: D1) => {
    const conf = p[side] ?? "";
    if (a.pr === "academics") return (ACADEMIC.has(conf) ? 0 : p.type === "Private" || p.type === "Service academy" ? 20 : 40) + (POWER.has(conf) ? 5 : 10);
    if (a.pr === "time") return POWER.has(conf) ? 40 : 10;
    if (a.pr === "money") return POWER.has(conf) ? 0 : 20;
    return 0; // "close to home": distance only
  };
  const radius = { local: 200, region: 500 };
  const cands = LIST.filter((p) => p[side]).map((p) => candAt(p, rankOf(p), p.l, o));
  // "Close to home" sorts by distance; the rest blend the priority with distance.
  const picked = pick(cands.map((c) => ({ ...c, rank: c.rank + (c.d ?? 3000) / 25 })), a.tr, o, 10, radius, "region");
  const matches = picked.map((c) => {
    const p = c.item;
    const conf = p[side] as string;
    const why = [distanceWhy(c, o), POWER.has(conf) ? "Power conference" : ACADEMIC.has(conf) ? "Academic conference" : "", p.type].filter(Boolean).join(" · ");
    return { name: p.n, sub: p.nick, logo: "", place: p.l, level: `NCAA D1 · ${conf} · ${side === "m" ? "Men's" : "Women's"}`, why, href: D1_POST, miles: roundMiles(c.d) };
  });
  return { matches, notes };
}

export const COLLEGE_LEVELS_HREF = LEVELS_POST;
