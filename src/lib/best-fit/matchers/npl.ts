// Best fit: N1 League clubs (formerly NPL; src/data/npl.json, the clubs of the former NPL member
// leagues). Pure: the data is passed in (match.ts passes npl.json and absolute crest URLs).
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { candAt, distanceWhy, pick, roundMiles, type Origin } from "../near";
import { uAge, type Answers, type Match } from "../shared";
import { RDU_FIRST_CLUB, isRduZip } from "@/data/npl";

export type NplClub = { s: string; n: string; l: string; st: string; lg: string; bg: string; site: string; r: number | null; rd: string; ft: number; fw: number };
export type NplLeague = { slug: string; n: string; short: string; region: string; ages: string };
export type NplData = { clubs: NplClub[]; leagues: NplLeague[] };

/** N1 conference label from a former NPL league name (Neil: NPL is never a current league; it's the
 *  National 1 League now). "VPSL NPL" -> "VPSL", "Florida Club Leagues (NPL)" -> "Florida Club Leagues",
 *  "NISL NPL Division" -> "NISL", "Texas Club Soccer League NPL (North Texas)" -> "Texas Club Soccer League (North Texas)". */
export function n1Name(name: string): string {
  const out = name.replace(/\s*\(NPL\)/g, "").replace(/\s*\bNPL\s+Division\b/g, "").replace(/\s*\bNPL\b\s*/g, " ").replace(/\s+/g, " ").trim();
  return out || "N1";
}

/** Leagues that also run U9-U12 / younger divisions (from each league's "ages" line). */
const YOUNGER = /U9|U10|U11|U12|11U|12U|Pre-NPL/i;

export function nplMatches(data: NplData, a: Answers, o: Origin, crest: (slug: string) => string = () => ""): { matches: Match[]; notes: string[] } {
  const notes: string[] = [];
  const league = new Map(data.leagues.map((l) => [l.slug, l]));
  const u = a.by ? uAge(a.by) : 0;
  const young = u > 0 && u < 13;
  if (young) notes.push(`Born ${a.by} means U${u}. Most N1 leagues start at U13; clubs marked "U9-U12 teams" are in conferences that also run younger teams.`);
  // A club listed in two leagues appears once (its first listing).
  const seen = new Set<string>();
  const clubs = data.clubs.filter((c) => c.l && (!c.bg || c.bg.toLowerCase() === a.g)).filter((c) => { const k = `${c.n.toLowerCase()}|${c.l}`; if (seen.has(k)) return false; seen.add(k); return true; });
  const strength = (c: NplClub) => (c.ft ? 0 : 200) + (c.r ?? 2000) / 10;
  // The age rule is only a label and a tie-break (Neil 2026-12-24): it never lifts a far club above a near one.
  const hasYoung = (c: NplClub) => YOUNGER.test(league.get(c.lg)?.ages ?? "");
  const rankOf = (c: NplClub) =>
    (young && !hasYoung(c) ? 0.01 : 0) + (a.lvl === "strong" ? strength(c) : a.lvl === "close" ? 0 : strength(c) / 4);
  const cands = clubs.map((c) => candAt(c, rankOf(c), c.l, o));
  const picked = a.lvl === "close" ? pick(cands.map((c) => ({ ...c, rank: c.rank + (c.d ?? 3000) / 10 })), a.tr, o) : pick(cands, a.tr, o);
  // RDU rule (Neil 2026-12-24): for Triangle zips IDF is #1 whenever it fits the answers (boys/girls).
  if (isRduZip(a.loc)) {
    const idf = cands.find((c) => c.item.s === RDU_FIRST_CLUB);
    if (idf) {
      const rest = picked.filter((c) => c.item.s !== RDU_FIRST_CLUB);
      picked.splice(0, picked.length, { ...idf, stretch: false, border: false }, ...rest.slice(0, 9));
    }
  }
  const top = picked[0] && league.get(picked[0].item.lg);
  if (top && !o.byState) { const full = n1Name(top.n), short = n1Name(top.short); notes.push(`Your closest N1 conference: ${full}${short !== full ? ` (${short})` : ""}.`); }
  const matches = picked.map((c) => {
    const p = c.item;
    const lg = league.get(p.lg);
    const why = [distanceWhy(c, o), p.r ? `Ranked #${p.r} nationally` : "", p.rd, p.ft ? `2026 Finals: ${p.ft} team${p.ft === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · ");
    return { name: p.n, logo: crest(p.s), ...(young && hasYoung(p) ? { chips: ["U9-U12 teams"] } : {}), place: p.l, level: lg ? `N1 · ${n1Name(lg.short)}` : "N1", why, href: lg ? `${MGP_ORIGIN}/npl/${lg.slug}` : p.site, miles: roundMiles(c.d), ...(c.border ? { border: true } : {}) };
  });
  return { matches, notes };
}
