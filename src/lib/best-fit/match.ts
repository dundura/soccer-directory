// "Find my best fit" matchers (server only): each guide turns the answers into its top 10 from the
// same data files its pages render. Distances come from src/data/best-fit/geo.json (Census Gazetteer
// centroids, built by scripts/best-fit-geo.py): the visitor's zip (3-digit area) or state, and each
// club's "City, ST".
import geo from "@/data/best-fit/geo.json";
import mlsCities from "@/data/best-fit/mls-cities.json";
import { ecnlProfiles, ecnlProfileForGuide, ECNL_PILLAR, ECNL_LABEL, type EcnlProfile } from "@/data/ecnl-profiles";
import { ecnlPillar } from "@/data/ecnl-clubs";
import { MLS_ACADEMIES, mlsAcademyMode } from "@/data/mls-academies";
import { WORLD_ACADEMIES, worldAcademyMode, worldCrest } from "@/data/world-academies";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { GUIDES, US_STATES, isZip, uAge, type Answers, type Gender, type Match } from "./shared";

type LatLng = [number, number];
const G = geo as unknown as { zip3: Record<string, [number, number, string]>; state: Record<string, [number, number, string]>; place: Record<string, LatLng> };

/** byState: only a state was given, so distances are from its middle (said as "In Texas" / "Out of state"). */
export type Origin = { at: LatLng; state: string; label: string; byState: boolean };

/** The visitor's location from a zip or a state code; null for an unknown zip. */
export function resolveOrigin(loc: string): Origin | null {
  if (isZip(loc)) {
    const z = G.zip3[loc.slice(0, 3)];
    return z ? { at: [z[0], z[1]], state: z[2], label: loc, byState: false } : null;
  }
  const s = G.state[loc];
  return s ? { at: [s[0], s[1]], state: loc, label: s[2], byState: true } : null;
}

export function miles(a: LatLng, b: LatLng): number {
  const r = Math.PI / 180;
  const h = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2;
  return 3959 * 2 * Math.asin(Math.sqrt(h));
}

const placeAt = (place: string): LatLng | null => G.place[place] ?? null;
const stateOf = (place: string) => place.match(/,\s*([A-Z]{2})$/)?.[1] ?? "";
const stateName = (code: string) => US_STATES.find(([c]) => c === code)?.[1] ?? code;

type Cand<T> = { item: T; rank: number; place: string; d: number | null; inState: boolean };

/** Shared travel rule: keep what fits the travel answer, best-ranked first; top up with the nearest
 *  others (marked as a longer drive) so there are always 10. "Anywhere" blends rank and distance. */
function pick<T>(cands: Cand<T>[], tr: Answers["tr"], o: Origin, n = 10): (Cand<T> & { stretch: boolean })[] {
  // With only a state, "close to home" can't be measured: it means in the state.
  const fits = (c: Cand<T>) =>
    tr === "any" ? true : tr === "local" && !o.byState ? c.d !== null && c.d <= 60 : c.inState || (!o.byState && c.d !== null && c.d <= 150);
  const score = (c: Cand<T>) => (tr === "any" ? c.rank + (c.d ?? 3000) / 60 : c.rank);
  const inside = cands.filter(fits).sort((a, b) => score(a) - score(b));
  const outside = cands.filter((c) => !fits(c)).sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9) || a.rank - b.rank);
  return [...inside.map((c) => ({ ...c, stretch: false })), ...outside.map((c) => ({ ...c, stretch: true }))].slice(0, n);
}

function distanceWhy(c: { d: number | null; inState: boolean; stretch: boolean }, o: Origin): string {
  if (o.byState || c.d === null) return c.inState ? `In ${stateName(o.state)}` : c.d === null ? "" : `Out of state (about ${Math.round(c.d / 50) * 50} mi)`;
  const mi = Math.round(c.d);
  if (mi < 15) return `Close to home (${mi} mi)`;
  return c.stretch ? `A longer drive: ${mi} mi from ${o.label}` : `${mi} mi from ${o.label}`;
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

function ecnlMatches(a: Answers, o: Origin): Match[] {
  const side: Gender = a.g;
  const clubs = ecnlProfiles(side).filter((c) => (a.lvl === "rl" ? c.rl : true) && c.l && c.l !== "Not listed");
  const cands: Cand<EcnlProfile>[] = clubs.map((c) => {
    const at = placeAt(c.l);
    return { item: c, rank: c.r, place: c.l, d: at ? miles(o.at, at) : null, inState: stateOf(c.l) === o.state };
  });
  return pick(cands, a.tr, o).map((c) => {
    const p = c.item;
    const record = p.nt ? plural(p.nt, "national title") : p.ft ? plural(p.ft, "national finals trip") : p.pb ? plural(p.pb, "playoff berth") : "";
    const why = [distanceWhy(c, o), record, a.lvl !== "ecnl" && p.rl ? "Has ECNL RL teams too" : "", `${p.c} conference`].filter(Boolean).join(" · ");
    return { name: p.n, logo: "", place: p.l, level: `#${p.r} ${ECNL_LABEL[side]}`, why, href: `${MGP_ORIGIN}/ecnl/${side}/${p.slug}`, miles: c.d === null ? undefined : Math.round(c.d) };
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
    return { name: m.name, logo: m.crest, place: c.place, level: `#${m.rank} MLS academy`, why, href: `${MGP_ORIGIN}/blog/${m.slug}`, miles: c.d === null ? undefined : Math.round(c.d) };
  });
}

const REGION: Record<string, (w: (typeof WORLD_ACADEMIES)[number]) => boolean> = {
  europe: (w) => w.region === "Europe",
  iberia: (w) => w.country === "Spain" || w.country === "Portugal",
  west: (w) => ["England", "France", "Netherlands"].includes(w.country),
  southam: (w) => w.region === "South America",
  any: () => true,
};
function worldMatches(a: Answers): Match[] {
  const list = WORLD_ACADEMIES.filter((w) => !w.us && REGION[a.lvl]?.(w)).sort((x, y) => x.r - y.r).slice(0, 10);
  return list.map((w) => ({
    name: w.n,
    logo: worldCrest(w),
    place: `${w.city}, ${w.country}`,
    level: w.spot ? "Spotlight academy" : `#${w.r} in the world`,
    why: [w.cies ? `#${w.cies} in the CIES training index` : "", w.alt && w.alt !== w.n ? w.alt : "", "Guest-play and ID-camp tips in the guide"].filter(Boolean).join(" · "),
    href: `${MGP_ORIGIN}/blog/${w.slug}`,
  }));
}

export type BestFitResult = { guide: string; matches: Match[]; notes: string[]; extra?: { title: string; match: Match } };

/** The top 10 for a guide, plus short notes (age, gender switch). Null for an unknown zip. */
export function bestFit(guideKey: string, a: Answers): BestFitResult | null {
  const o = resolveOrigin(a.loc);
  if (!o) return null;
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
  if (guide === "world" && a.g === "girls") notes.push("Most of these academies are best known for their boys' programs; each guide covers the girls' side where there is one.");
  if (guide === "ecnl") return { guide, matches: ecnlMatches(a, o), notes };
  if (guide === "mls") return { guide, matches: mlsMatches(a, o), notes };
  if (guide === "world") {
    // A US stepping stone: the closest MLS academy to home (boys).
    const near = a.g === "boys" ? mlsMatches({ ...a, lvl: "any", tr: "any" }, o)[0] : undefined;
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
  return null;
}

export const ecnlPillarHref = (side: Gender) => `${MGP_ORIGIN}/blog/${ECNL_PILLAR[side]}`;
export const guideName = (key: string) => GUIDES[key]?.name ?? "clubs";
