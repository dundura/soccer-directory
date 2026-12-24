// Best fit: Girls Academy clubs (src/data/ga-profiles.json, the 117 clubs the GA pillar and
// /girls-academy/<club> pages render).
import { GA_LABEL, gaCrest, gaPlace, gaProfilePath, gaProfiles, type GaProfile } from "@/data/ga-profiles";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { candAt, distanceWhy, pick, plural, roundMiles, type Origin } from "../near";
import { uAge, type Answers, type Match } from "../shared";

export function gaMatches(a: Answers, o: Origin): { matches: Match[]; notes: string[] } {
  const notes: string[] = [];
  if (a.by && uAge(a.by) < 13) notes.push(`Born ${a.by} means U${uAge(a.by)} in 2026-27. GA starts at U13, and many of these clubs run younger teams, so they're the ones to watch.`);
  const clubs = gaProfiles().filter((c) => gaPlace(c) && (a.lvl !== "aspire" || c.asp === true));
  const cands = clubs.map((c) => candAt<GaProfile>(c, c.r, gaPlace(c), o));
  const matches = pick(cands, a.tr, o).map((c) => {
    const p = c.item;
    const record = p.nt ? plural(p.nt, "national title") : p.nf ? plural(p.nf, "national finals trip") : p.cct ? plural(p.cct, "conference title") : "";
    const why = [distanceWhy(c, o), record, a.lvl !== "ga" && p.asp ? "Runs GA Aspire" : "", p.ecnl.length ? "Also ECNL" : "", `${p.c} conference`].filter(Boolean).join(" · ");
    return { name: p.n, logo: gaCrest(p.slug), place: p.l, level: `#${p.r} ${GA_LABEL}`, why, href: `${MGP_ORIGIN}${gaProfilePath(p.slug)}`, miles: roundMiles(c.d), ...(c.border ? { border: true } : {}) };
  });
  return { matches, notes };
}
