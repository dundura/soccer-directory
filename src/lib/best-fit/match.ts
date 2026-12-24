// "Find my best fit" matchers (server only): each guide turns the answers into its top 10 from the
// same data files its pages render. Distances come from src/data/best-fit/geo.json (Census Gazetteer
// centroids, built by scripts/best-fit-geo.py): the visitor's zip (3-digit area) or state, and each
// club's "City, ST".
import mlsCities from "@/data/best-fit/mls-cities.json";
import { ecnlProfiles, ecnlProfileForGuide, ECNL_PILLAR, ECNL_LABEL, type EcnlProfile } from "@/data/ecnl-profiles";
import { ecnlPillar } from "@/data/ecnl-clubs";
import { MLS_ACADEMIES, mlsAcademyMode } from "@/data/mls-academies";
import { WORLD_ACADEMIES, worldAcademyMode, worldCrest } from "@/data/world-academies";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { GUIDES, uAge, type Answers, type Gender, type Match } from "./shared";
import { distanceWhy, miles, pick, placeAt, resolveOrigin, stateOf, type Cand, type Origin } from "./near";
import { isTournamentPillar } from "@/data/tournaments";
import { collegeHeader } from "@/data/college-soccer";
import { isGaPillar } from "@/data/ga-profiles";
import { tournamentMatches } from "./matchers/tournaments";
import { collegeMatches } from "./matchers/college";
import { gaMatches } from "./matchers/ga";
import { COLLEGE_CLUB_POST, collegeClubMatches } from "./matchers/college-club";
import { INDEP_CLUBS, indepCrest, indepMode } from "@/data/mlsnext-independent";
import { mlsNextMatches } from "./matchers/mlsnext";
import nplData from "@/data/npl.json";
import { isNplPillar, nplCrest } from "@/data/npl";
import { nplMatches, type NplData } from "./matchers/npl";
import { HBCU_PILLAR_SLUG, HBCU_SCHOOLS, hbcuCrest } from "@/data/hbcu-soccer";
import { hbcuMatches } from "./matchers/hbcu";
import { CANADA_PILLAR_SLUG, CANADA_PROGRAMS, CONFERENCES, canadaCrest } from "@/data/canada-college";
import { canadaMatches } from "./matchers/canada";
import { CLUB_SOCCER_PILLAR } from "@/data/college-club-soccer";
import { PYRAMID_PILLAR } from "@/data/us-soccer-pyramid";

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

function ecnlMatches(a: Answers, o: Origin): Match[] {
  const side = a.g === "boys" ? "boys" : "girls";
  const clubs = ecnlProfiles(side).filter((c) => (a.lvl === "rl" ? c.rl : true) && c.l && c.l !== "Not listed");
  const cands: Cand<EcnlProfile>[] = clubs.map((c) => {
    const at = placeAt(c.l);
    return { item: c, rank: c.r, place: c.l, d: at ? miles(o.at, at) : null, inState: stateOf(c.l) === o.state };
  });
  return pick(cands, a.tr, o).map((c) => {
    const p = c.item;
    const record = p.nt ? plural(p.nt, "national title") : p.ft ? plural(p.ft, "national finals trip") : p.pb ? plural(p.pb, "playoff berth") : "";
    const why = [distanceWhy(c, o), record, a.lvl !== "ecnl" && p.rl ? "Has ECNL RL teams too" : "", `${p.c} conference`].filter(Boolean).join(" · ");
    return { name: p.n, logo: "", place: p.l, level: `#${p.r} ${ECNL_LABEL[side]}`, why, href: `${MGP_ORIGIN}/ecnl/${side}/${p.slug}`, miles: c.d === null ? undefined : Math.round(c.d), ...(c.border ? { border: true } : {}) };
  });
}

const MLS_CITY = mlsCities as Record<string, string>;
function mlsMatches(a: Answers, o: Origin): Match[] {
  const max = a.lvl === "top10" ? 10 : a.lvl === "top20" ? 20 : 99;
  const list = MLS_ACADEMIES.filter((m) => m.rank <= max);
  const cands = list.map((m) => {
    const place = MLS_CITY[m.club] ?? "";
    const at = placeAt(place);
    return { item: m, rank: m.rank, place, d: at ? miles(o.at, at) : null, inState: stateOf(place) === o.state };
  });
  // "Any MLS academy": closest first, whatever the travel answer says.
  const picked = a.lvl === "any" ? pick(cands.map((c) => ({ ...c, rank: (c.d ?? 3000) / 10 })), a.tr, o) : pick(cands, a.tr, o);
  return picked.map((c) => {
    const m = c.item;
    const why = [distanceWhy(c, o), m.rank <= 5 ? "One of the top 5 pro pathways" : m.rank <= 10 ? "Top-10 pro pathway" : "MLS NEXT academy, free to play"].filter(Boolean).join(" · ");
    return { name: m.name, logo: m.crest, place: c.place, level: `#${m.rank} MLS academy`, why, href: `${MGP_ORIGIN}/blog/${m.slug}`, cta: "Read the academy guide", miles: c.d === null ? undefined : Math.round(c.d), ...(c.border ? { border: true } : {}) };
  });
}

const REGION: Record<string, (w: (typeof WORLD_ACADEMIES)[number]) => boolean> = {
  europe: (w) => w.region === "Europe",
  iberia: (w) => w.country === "Spain" || w.country === "Portugal",
  west: (w) => ["England", "France", "Netherlands"].includes(w.country),
  southam: (w) => w.region === "South America",
  any: () => true,
};
/** "Real Madrid · La Fabrica", "FC Barcelona · La Masia" (design 05 results): the academy's own name when it has one. */
function worldName(w: (typeof WORLD_ACADEMIES)[number]): string {
  const alt = (w.alt ?? "").replace(/^Barca\s+/, "");
  if (!alt || alt === w.n || alt.length <= 4 || alt.toLowerCase().includes(w.n.toLowerCase().split(" ")[0])) return w.n;
  return `${w.n} · ${alt}`;
}

function worldMatches(a: Answers): Match[] {
  const list = WORLD_ACADEMIES.filter((w) => !w.us && REGION[a.lvl]?.(w)).sort((x, y) => x.r - y.r).slice(0, 10);
  return list.map((w) => ({
    name: worldName(w),
    logo: worldCrest(w),
    place: `${w.city}, ${w.country}`,
    level: w.spot ? "Spotlight academy" : `#${w.r} in the world`,
    why: [w.idx ? `Academy index ${Math.round(w.idx)}` : "", w.cies ? `CIES #${w.cies}` : "", w.region].filter(Boolean).join(" · "),
    href: `${MGP_ORIGIN}/blog/${w.slug}`,
    cta: "Read the academy guide",
  }));
}

export type BestFitResult = { guide: string; matches: Match[]; notes: string[]; extra?: { title: string; match: Match } };

type Found = { matches: Match[]; notes: string[] };
/** Guides whose data lives on branches that haven't merged yet register here after the merge
 *  (see docs/best-fit-wizard.md "Pending guides"): npl, hbcu, canada, clubs. */
const abs = (p: string) => (p ? `${MGP_ORIGIN}${p}` : "");
const NPL = nplData as unknown as NplData;
const nplFound = (a: Answers, o: Origin) => nplMatches(NPL, a, o, (slug) => abs(nplCrest(slug)));
const confName = (id: string) => CONFERENCES.find((c) => c.id === id)?.name ?? id.toUpperCase();

/** US soccer pyramid: the top youth leagues near you (ECNL / GA for girls, MLS NEXT for boys), N1, or a mix. */
function pyramidMatches(a: Answers, o: Origin): Found {
  const top = (): Found => {
    if (a.g === "girls") {
      const ga = gaMatches({ ...a, lvl: "any" }, o).matches;
      const ec = ecnlMatches({ ...a, lvl: "any" }, o);
      return { matches: byMiles([...ec, ...ga]), notes: [] };
    }
    const mls = MLS_ACADEMIES.map((m) => ({ rank: m.rank, name: m.name, slug: m.slug, crest: m.crest, place: MLS_CITY[m.club] ?? "" }));
    const crest = (slug: string) => abs(indepCrest(slug) ?? "");
    return mlsNextMatches(INDEP_CLUBS, mls, "mlsnext", { ...a, lvl: "any" }, o, crest);
  };
  const n1 = () => nplFound({ ...a, lvl: "any" }, o);
  if (a.lvl === "top") return top();
  if (a.lvl === "n1") return n1();
  const t = top(), n = n1();
  const mix: Match[] = [];
  for (let i = 0; mix.length < 10 && (i < t.matches.length || i < n.matches.length); i++) {
    for (const m of [t.matches[i], n.matches[i]]) if (m && mix.length < 10 && !mix.some((x) => x.name === m.name)) mix.push(m);
  }
  return { matches: mix, notes: [...t.notes, ...n.notes.filter((x) => !x.startsWith("Born"))] };
}
/** Closest first (unknown distances last), de-duplicated by name, top 10. */
function byMiles(list: Match[]): Match[] {
  const seen = new Set<string>();
  return [...list].sort((x, y) => (x.miles ?? 9999) - (y.miles ?? 9999)).filter((m) => (seen.has(m.name) ? false : (seen.add(m.name), true))).slice(0, 10);
}

const PENDING: Record<string, (a: Answers, o: Origin | null) => Found | null> = {
  npl: (a, o) => (o ? nplFound(a, o) : null),
  hbcu: (a, o) => (o ? hbcuMatches(HBCU_SCHOOLS, a, o, (slug) => abs(hbcuCrest(slug))) : null),
  canada: (a) => canadaMatches(CANADA_PROGRAMS, a, (slug) => abs(canadaCrest(slug)), confName),
  pyramid: (a, o) => (o ? pyramidMatches(a, o) : null),
};

/** False for guides whose data hasn't merged yet (their questions work; results wait for the merge). */
export function isWired(guideKey: string): boolean {
  return ["ecnl", "mls", "world", "tournaments", "college", "ga", "collegeclub", "mlsnext", "indep"].includes(guideKey) || !!PENDING[guideKey];
}

/** The top 10 for a guide, plus short notes (age, gender switch). Null for an unknown zip.
 *  "Nearby, just over the border" matches always come after the in-state ones (mixed lists too). */
export function bestFit(guideKey: string, a: Answers): BestFitResult | null {
  const r = bestFitRaw(guideKey, a);
  return r ? { ...r, matches: [...r.matches.filter((m) => !m.border), ...r.matches.filter((m) => m.border)] } : r;
}

function bestFitRaw(guideKey: string, a: Answers): BestFitResult | null {
  if (GUIDES[guideKey]?.loc === "canada") {
    const r = PENDING[guideKey]?.(a, null);
    return r ? { guide: guideKey, ...r } : null;
  }
  const o = resolveOrigin(a.loc);
  if (!o) return null;
  if (guideKey === "tournaments") return { guide: guideKey, ...tournamentMatches(a, o) };
  if (guideKey === "college") return { guide: guideKey, ...collegeMatches(a, o) };
  if (guideKey === "ga") return { guide: guideKey, ...gaMatches(a, o) };
  if (guideKey === "collegeclub") return { guide: guideKey, ...collegeClubMatches(a, o) };
  if (guideKey === "mlsnext" || guideKey === "indep") {
    if (a.g === "girls") {
      const r = gaMatches({ ...a, lvl: "any" }, o);
      return { guide: "ga", matches: r.matches, notes: ["MLS NEXT is for boys, so here are the top Girls Academy clubs for you instead.", ...r.notes] };
    }
    const mls = MLS_ACADEMIES.map((m) => ({ rank: m.rank, name: m.name, slug: m.slug, crest: m.crest, place: MLS_CITY[m.club] ?? "" }));
    const crest = (slug: string) => { const c = indepCrest(slug); return c ? `${MGP_ORIGIN}${c}` : ""; };
    return { guide: guideKey, ...mlsNextMatches(INDEP_CLUBS, mls, guideKey, a, o, crest) };
  }
  if (PENDING[guideKey]) { const r = PENDING[guideKey](a, o); return r ? { guide: guideKey, ...r } : null; }
  const notes: string[] = [];
  const u = uAge(a.by);
  let guide = guideKey;
  if (guide === "mls" && a.g === "girls") {
    notes.push("MLS academies are boys' programs, so here are the top ECNL Girls clubs for you instead.");
    guide = "ecnl";
    a = { ...a, lvl: "any" };
  }
  if ((guide === "ecnl" || guide === "mls") && u < 13) notes.push(`Born ${a.by} means U${u} in 2026-27. These programs start at U13, and many run pre-academy or Pre-ECNL teams for younger players, so they're still the ones to watch.`);
  if (u > 19) notes.push("Born before 2008: these youth programs end at U19.");
  if (guide === "world" && a.g === "girls") notes.push("Most of these academies are boys' programs. Ask each one about its women's academy.");
  if (guide === "ecnl") return { guide, matches: ecnlMatches(a, o), notes };
  if (guide === "mls") return { guide, matches: mlsMatches(a, o), notes };
  if (guide === "world") {
    // A US stepping stone: the closest MLS academy to home (boys).
    const near = mlsMatches({ ...a, g: "boys", lvl: "any", tr: "any" }, o)[0];
    return { guide, matches: worldMatches(a), notes, extra: near ? { title: "Closest MLS academy to you", match: near } : undefined };
  }
  return null;
}

/** Which guide (and default side) a MyGuestPlayers page belongs to, or null for pages without the wizard. */
export function bestFitForSlug(slug: string): { guide: string; g?: Gender } | null {
  const pillar = ecnlPillar(slug);
  if (pillar) return { guide: "ecnl", g: pillar };
  const club = ecnlProfileForGuide(slug);
  if (club) return { guide: "ecnl", g: club.side };
  if (mlsAcademyMode(slug)) return { guide: "mls", g: "boys" };
  if (worldAcademyMode(slug) || WORLD_ACADEMIES.some((w) => w.slug === slug)) return { guide: "world" };
  if (isTournamentPillar(slug)) return { guide: "tournaments" };
  if (collegeHeader(slug)) return { guide: "college" };
  if (isGaPillar(slug)) return { guide: "ga", g: "girls" };
  if (slug === COLLEGE_CLUB_POST || slug === CLUB_SOCCER_PILLAR) return { guide: "collegeclub" };
  if (isNplPillar(slug)) return { guide: "npl" };
  if (slug === HBCU_PILLAR_SLUG) return { guide: "hbcu" };
  if (slug === CANADA_PILLAR_SLUG) return { guide: "canada" };
  if (slug === PYRAMID_PILLAR) return { guide: "pyramid" };
  // Independent MLS NEXT: the pillar explains both divisions; club guides rank the independents.
  const indep = indepMode(slug);
  if (indep === "pillar") return { guide: "mlsnext", g: "boys" };
  if (indep === "guide") return { guide: "indep", g: "boys" };
  return null;
}

export const ecnlPillarHref = (side: "girls" | "boys") => `${MGP_ORIGIN}/blog/${ECNL_PILLAR[side]}`;
export const guideName = (key: string) => GUIDES[key]?.name ?? "clubs";
