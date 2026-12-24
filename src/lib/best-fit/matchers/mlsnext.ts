// Best fit: MLS NEXT (two guides). "mlsnext" asks Homegrown vs Academy Division (MLS academies +
// independent clubs); "indep" ranks the independent clubs by what matters most. Independent clubs come
// from src/data/mlsnext-independent.json (merged 2026-12-24). The data is
// passed in (match.ts feeds INDEP_CLUBS + MLS_ACADEMIES).
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { candAt, distanceWhy, pick, roundMiles, type Origin } from "../near";
import { uAge, type Answers, type Match } from "../shared";

/** ad: true = Academy Division, false = Homegrown Division. best/ba: best team's national rank and age. */
export type IndepClubIn = { slug: string; r: number; n: string; l: string; ad: boolean; t25: number; best: number | null; ba?: string; pro?: string };
/** The 30 MLS academies (MLS_ACADEMIES + their "City, ST"). */
export type MlsAcademyIn = { rank: number; name: string; slug: string; crest: string; place: string };

type Row = { name: string; place: string; rank: number; tag: string; proof: string; href: string; logo: string; ba?: string; t25: number; pro?: string };

export function mlsNextMatches(clubs: IndepClubIn[], mls: MlsAcademyIn[], guide: "mlsnext" | "indep", a: Answers, o: Origin, crest: (slug: string) => string = () => ""): { matches: Match[]; notes: string[] } {
  const notes: string[] = [];
  const u = a.by ? uAge(a.by) : 0;
  if (u && u < 13) notes.push(`Born ${a.by} means U${u}. MLS NEXT starts at U13, so these are the clubs to watch.`);
  const indep: Row[] = clubs.map((c) => ({
    name: c.n, place: c.l, rank: c.r + 30, tag: c.ad ? "Academy Division" : "Homegrown Division · independent",
    proof: c.best ? `Best team: ${c.ba}, #${c.best} in the country` : "", href: `${MGP_ORIGIN}/mls-next/${c.slug}`, logo: crest(c.slug), ba: c.ba, t25: c.t25, pro: c.pro && !/^no pro/i.test(c.pro) ? c.pro : undefined,
  }));
  const academies: Row[] = mls.map((m) => ({ name: m.name, place: m.place, rank: m.rank, tag: "Homegrown Division · MLS academy", proof: `#${m.rank} MLS academy`, href: `${MGP_ORIGIN}/blog/${m.slug}`, logo: m.crest, t25: 0, pro: "" }));
  let rows: Row[];
  if (guide === "indep") rows = indep;
  else if (a.lvl === "homegrown") rows = [...academies, ...indep.filter((r) => r.tag.startsWith("Homegrown"))];
  else if (a.lvl === "academy") rows = indep.filter((r) => r.tag === "Academy Division");
  else rows = [...academies, ...indep];

  const rankOf = (r: Row) => {
    if (guide !== "indep") return r.rank;
    if (a.lvl === "pro") return (r.pro ? 0 : 100) + r.rank;
    if (a.lvl === "ranked") return (u && r.ba === `U${u}` ? 0 : 50) - r.t25 * 5 + r.rank / 2;
    return 0; // close to home
  };
  const cands = rows.map((r) => candAt(r, rankOf(r), r.place, o));
  const picked = guide === "indep" && a.lvl === "close" ? pick(cands.map((c) => ({ ...c, rank: (c.d ?? 3000) / 10 })), a.tr, o) : pick(cands, a.tr, o);
  const matches = picked.map((c) => {
    const r = c.item;
    const why = [r.proof, r.t25 ? `${r.t25} team${r.t25 === 1 ? "" : "s"} in the national top 25` : "", r.pro ? `Pro alumni: ${r.pro}` : ""].filter(Boolean).join(" · ") || distanceWhy(c, o);
    const mi = roundMiles(c.d);
    const chip = r.tag === "Homegrown Division · MLS academy" ? "Homegrown · MLS academy" : r.tag === "Homegrown Division · independent" ? "Homegrown · independent" : r.tag;
    return { name: r.name, logo: r.logo, place: r.place, level: mi !== undefined ? `${mi} mi` : "", chips: [chip], why, href: r.href, miles: mi, cta: r.href.includes("/blog/") ? "Read the academy guide" : undefined, ...(c.border ? { border: true } : {}) };
  });
  return { matches, notes };
}
