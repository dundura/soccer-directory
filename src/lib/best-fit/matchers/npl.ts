// Best fit: N1 League clubs (formerly NPL; src/data/npl.json, the clubs of the former NPL member
// leagues). Pure: the data is passed in (match.ts passes npl.json and absolute crest URLs).
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { candAt, distanceWhy, pick, roundMiles, type Origin } from "../near";
import { uAge, type Answers, type Match } from "../shared";

export type NplClub = { s: string; n: string; l: string; st: string; lg: string; bg: string; site: string; r: number | null; rd: string; ft: number; fw: number };
export type NplLeague = { slug: string; n: string; short: string; region: string; ages: string };
export type NplData = { clubs: NplClub[]; leagues: NplLeague[] };

/** Leagues that also run U9-U12 / younger divisions (from each league's "ages" line). */
const YOUNGER = /U9|U10|U11|U12|11U|12U|Pre-NPL/i;

export function nplMatches(data: NplData, a: Answers, o: Origin, crest: (slug: string) => string = () => ""): { matches: Match[]; notes: string[] } {
  const notes: string[] = [];
  const league = new Map(data.leagues.map((l) => [l.slug, l]));
  const u = a.by ? uAge(a.by) : 0;
  if (u && u < 13) notes.push(`Born ${a.by} means U${u}. Most N1 leagues start at U13; some run teams for U9-U12, and those clubs are listed first.`);
  // A club listed in two leagues appears once (its first listing).
  const seen = new Set<string>();
  const clubs = data.clubs.filter((c) => c.l && (!c.bg || c.bg.toLowerCase() === a.g)).filter((c) => { const k = `${c.n.toLowerCase()}|${c.l}`; if (seen.has(k)) return false; seen.add(k); return true; });
  const strength = (c: NplClub) => (c.ft ? 0 : 200) + (c.r ?? 2000) / 10;
  const rankOf = (c: NplClub) =>
    (u && u < 13 && !YOUNGER.test(league.get(c.lg)?.ages ?? "") ? 1000 : 0) + (a.lvl === "strong" ? strength(c) : a.lvl === "close" ? 0 : strength(c) / 4);
  const cands = clubs.map((c) => candAt(c, rankOf(c), c.l, o));
  const picked = a.lvl === "close" ? pick(cands.map((c) => ({ ...c, rank: c.rank + (c.d ?? 3000) / 10 })), a.tr, o) : pick(cands, a.tr, o);
  const top = picked[0] && league.get(picked[0].item.lg);
  if (top && !o.byState) notes.push(`Your closest league: ${top.n} (${top.short}).`);
  const matches = picked.map((c) => {
    const p = c.item;
    const lg = league.get(p.lg);
    const why = [distanceWhy(c, o), p.r ? `Ranked #${p.r} nationally` : "", p.rd, p.ft ? `2026 Finals: ${p.ft} team${p.ft === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · ");
    return { name: p.n, logo: crest(p.s), place: p.l, level: lg ? `N1 · ${lg.short}` : "N1", why, href: lg ? `${MGP_ORIGIN}/npl/${lg.slug}` : p.site, miles: roundMiles(c.d) };
  });
  return { matches, notes };
}
