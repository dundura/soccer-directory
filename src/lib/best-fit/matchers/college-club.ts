// Best fit: college club soccer (NIRSA). src/data/best-fit/college-club.json is the 50-team ranking
// from the "Best college club soccer teams 2026-27" post (To Do 158 ranking CSV). Teams only have a
// state, so distances are state to state; "my NIRSA region" is the region of the closest ranked team.
import data from "@/data/best-fit/college-club.json";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { CLUB_SOCCER_CRESTS, CLUB_SOCCER_PILLAR, clubSoccerCrest } from "@/data/college-club-soccer";
import { miles, resolveOrigin, stateName, type Origin } from "../near";
import type { Answers, Match } from "../shared";

type Team = { r: number; n: string; full: string; st: string; g: "boys" | "girls"; rg: string; pts: number; nat: number; ti: number; f4: number; tiAll: number; natAll: number; best: string; url: string; ig: string; d1: boolean };
const TEAMS = data as Team[];
export const COLLEGE_CLUB_POST = "best-college-club-soccer-teams-2026-27";

/** The guide's crest for a team ("Texas A&M" -> texas-aandm), or "" for the initials badge. */
const CRESTS = new Set<string>(CLUB_SOCCER_CRESTS);
function crestFor(name: string): string {
  const key = name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return CRESTS.has(key) ? `${MGP_ORIGIN}${clubSoccerCrest(key as (typeof CLUB_SOCCER_CRESTS)[number])}` : "";
}

export function collegeClubMatches(a: Answers, o: Origin): { matches: Match[]; notes: string[] } {
  const side = TEAMS.filter((t) => t.g === a.g);
  const at = (t: Team) => resolveOrigin(t.st)?.at ?? null;
  const dist = (t: Team) => { const p = at(t); return t.st === o.state ? 0 : p ? miles(o.at, p) : 3000; };
  const nearest = [...side].sort((x, y) => dist(x) - dist(y))[0];
  const region = nearest?.rg ?? "";
  const fits = (t: Team) => (a.tr === "local" ? t.st === o.state : a.tr === "state" ? t.rg === region : true);
  const score = (t: Team) => (a.lvl === "close" ? dist(t) : a.lvl === "d1" ? (t.d1 ? 0 : 500) + t.r : t.r);
  const keep = side;
  const inside = keep.filter(fits).sort((x, y) => score(x) - score(y));
  const outside = keep.filter((t) => !fits(t)).sort((x, y) => dist(x) - dist(y) || x.r - y.r);
  const notes = a.tr === "state" && region ? [`Your NIRSA region: Region ${region}.`] : [];
  const matches = [...inside, ...outside].slice(0, 10).map((t) => {
    const titles = t.tiAll ? `${t.tiAll} national title${t.tiAll === 1 ? "" : "s"} all time` : "";
    const why = [t.best, `${t.nat} nationals since 2016`, titles, t.d1 ? "School also has D1 varsity soccer" : "", t.st === o.state ? `In ${stateName(o.state)}` : ""].filter(Boolean).join(" · ");
    return { name: t.n, logo: crestFor(t.n), place: stateName(t.st), level: `#${t.r} ${t.g === "boys" ? "men's" : "women's"} club team · Region ${t.rg}`, why, href: t.url || `${MGP_ORIGIN}/blog/${CLUB_SOCCER_PILLAR}`, cta: t.url ? "Tryouts and club info" : undefined };
  });
  return { matches, notes };
}
