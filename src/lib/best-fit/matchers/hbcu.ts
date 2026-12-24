// Best fit: HBCU soccer programs (branch feat/mgp-hbcu-soccer, HBCU_SCHOOLS in src/data/hbcu-soccer.ts).
// Pure: the data is passed in, so this compiles before that branch merges. Wire-up after the merge:
//   import { HBCU_SCHOOLS } from "@/data/hbcu-soccer";  hbcuMatches(HBCU_SCHOOLS, a, o, logoFn)
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { candAt, distanceWhy, pick, roundMiles, type Origin } from "../near";
import type { Answers, Match } from "../shared";

export type HbcuTeamIn = { conf: string; coach?: string; rec?: string; hon?: string };
export type HbcuSchoolIn = { slug: string; n: string; short: string; city: string; state: string; div: string; men?: HbcuTeamIn; women?: HbcuTeamIn };

const DIV_ORDER: Record<string, number> = { "NCAA D1": 0, "NCAA D2": 1, NAIA: 2 };

export function hbcuMatches(schools: HbcuSchoolIn[], a: Answers, o: Origin, logo: (slug: string) => string = () => ""): { matches: Match[]; notes: string[] } {
  const team = (s: HbcuSchoolIn) => (a.g === "boys" ? s.men : s.women);
  const list = schools.filter((s) => team(s) && (a.lvl === "any" || s.div === a.lvl));
  const cands = list.map((s) => candAt(s, (DIV_ORDER[s.div] ?? 3) * 10, `${s.city}, ${s.state}`, o));
  const picked = pick(cands.map((c) => ({ ...c, rank: c.rank + (c.d ?? 3000) / 25 })), a.tr, o, 10, { local: 200, region: 500 }, "region");
  const notes = picked.length < 10 ? [`There are ${list.length} HBCU ${a.g === "boys" ? "men's" : "women's"} programs at that level, so your list has all of them.`] : [];
  const matches = picked.map((c) => {
    const s = c.item;
    const t = team(s) as HbcuTeamIn;
    const why = [distanceWhy(c, o), t.coach ? `Coach: ${t.coach}` : "", t.rec ? `Record ${t.rec}` : "", t.hon ?? ""].filter(Boolean).join(" · ");
    return { name: s.short, logo: logo(s.slug), place: `${s.city}, ${s.state}`, level: `${s.div} · ${t.conf} · ${a.g === "boys" ? "Men's" : "Women's"}`, why, href: `${MGP_ORIGIN}/hbcu-soccer/${s.slug}`, miles: roundMiles(c.d) };
  });
  return { matches, notes };
}
