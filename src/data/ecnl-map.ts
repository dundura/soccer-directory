import data from "./ecnl-map.json";
import { ecnlProfiles } from "./ecnl-profiles";

/** One club on the ECNL pillar maps (Neil 2026-12-24). Built offline from the pillar tables:
 *  city/state -> Census Gazetteer 2024 coordinates -> Albers USA (d3 geoAlbersUsa, 975x610).
 *  r rank, n name, l "City, ST", c conference, x/y map position, g club guide path,
 *  s Soccer Near Me path, sl its link label in the table, p the club profile page path,
 *  k the club crest ("" = none yet: initials; the Girls Academy and independent MLS NEXT maps set it),
 *  ki initials shown when there is no crest. */
export type EcnlMapClub = { r: number; n: string; l: string; c: string; x: number; y: number; g?: string; s?: string; sl?: string; p?: string; k?: string; ki?: string };
export type EcnlMapSide = "girls" | "boys";

const PILLARS: Record<string, EcnlMapSide> = {
  "ecnl-girls-clubs-list-rankings-2026-27": "girls",
  "ecnl-boys-clubs-list-rankings-2026-27": "boys",
};

/** The map's side for a pillar post (by slug or canonical URL), else null. */
export function ecnlMapSide(slugOrUrl: string): EcnlMapSide | null {
  const slug = slugOrUrl.replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop() ?? "";
  return PILLARS[slug] ?? null;
}

export function ecnlMapClubs(side: EcnlMapSide): EcnlMapClub[] {
  const bySlug = new Map(ecnlProfiles(side).map((c) => [c.r, c.slug]));
  return (data as Record<EcnlMapSide, EcnlMapClub[]>)[side].map((c) => {
    const slug = bySlug.get(c.r);
    return slug ? { ...c, p: `/ecnl/${side}/${slug}` } : c;
  });
}
