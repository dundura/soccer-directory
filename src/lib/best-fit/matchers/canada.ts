// Best fit: college soccer in Canada (sd-canada build, CANADA_PROGRAMS in src/data/canada-college-data.ts).
// Pure: the data is passed in, so this compiles before that build merges. Wire-up after the merge:
//   import { CANADA_PROGRAMS } from "@/data/canada-college-data";  canadaMatches(CANADA_PROGRAMS, a, logoFn, confNameFn)
// The visitor answers a province (or "US"), not a zip, so this guide matches by province.
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { CA_PROVINCES, type Answers, type Match } from "../shared";

export type CanadaProgramIn = { slug: string; n: string; team: string; city: string; prov: string; assoc: string; conf: string; div?: string; m: boolean; w: boolean; natM: number[]; natW: number[]; cM: number[]; cW: number[] };

export function canadaMatches(programs: CanadaProgramIn[], a: Answers, logo: (slug: string) => string = () => "", confName: (id: string) => string = (id) => id.toUpperCase()): { matches: Match[]; notes: string[] } {
  const men = a.g === "boys";
  const list = programs.filter((p) => (men ? p.m : p.w) && (a.lvl === "any" || p.assoc === a.lvl));
  const nat = (p: CanadaProgramIn) => (men ? p.natM : p.natW);
  const conf = (p: CanadaProgramIn) => (men ? p.cM : p.cW);
  const titles = (p: CanadaProgramIn) => nat(p).length * 3 + conf(p).length;
  const home = a.loc !== "US" ? a.loc : "";
  const fits = (p: CanadaProgramIn) => ((a.tr === "state" || a.tr === "local") && home ? p.prov === home : true);
  const score = (p: CanadaProgramIn) => (a.pr === "close" ? (p.prov === home ? 0 : 100) - titles(p) / 100 : a.pr === "titles" ? -titles(p) : (p.prov === home ? -5 : 0) - titles(p));
  const inside = list.filter(fits).sort((x, y) => score(x) - score(y));
  // "Anywhere in my province": only that province, even if that means fewer than 10 (Neil 2026-12-24).
  const outside = a.tr === "state" && home ? [] : list.filter((p) => !fits(p)).sort((x, y) => score(x) - score(y));
  const notes = a.loc === "US" ? ["Canadian schools recruit US players too. Check each program's eligibility and study-permit rules."] : [];
  const provName = (c: string) => CA_PROVINCES.find(([k]) => k === c)?.[1] ?? c;
  const matches = [...inside, ...outside].slice(0, 10).map((p) => {
    const n = nat(p), c = conf(p);
    const why = [n.length ? `National champions ${n.join(", ")}` : "", c.length ? `Conference titles: ${c.length}` : "", home && p.prov === home ? `In ${provName(home)}` : ""].filter(Boolean).join(" · ");
    return { name: p.team, logo: logo(p.slug), place: `${p.city}, ${p.prov}`, level: `${p.assoc} · ${confName(p.conf)}${p.div ? ` (${p.div})` : ""}`, why, href: `${MGP_ORIGIN}/canada-college-soccer/${p.slug}` };
  });
  return { matches, notes };
}
