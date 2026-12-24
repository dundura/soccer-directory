// "Find my best fit": distances and the shared travel rule (server only). Coordinates come from
// src/data/best-fit/geo.json (Census Gazetteer centroids, built by scripts/best-fit-geo.py): the
// visitor's zip (3-digit area) or state, and each club's "City, ST".
import geo from "@/data/best-fit/geo.json";
// Full 5-digit zip centroids (Census ZCTA Gazetteer 2024), so "close to home" is measured from the
// visitor's own zip, not the middle of its 3-digit area (Neil 2026-12-24: 27519 is Cary, not Raleigh).
import zip5 from "@/data/best-fit/zip5.json";
import { US_STATES, isZip, type Answers } from "./shared";

export type LatLng = [number, number];
const G = geo as unknown as { zip3: Record<string, [number, number, string]>; state: Record<string, [number, number, string]>; place: Record<string, LatLng> };

/** byState: only a state was given, so distances are from its middle (said as "In Texas" / "Out of state"). */
export type Origin = { at: LatLng; state: string; label: string; byState: boolean };

/** The visitor's location from a zip or a state code; null for an unknown zip. */
export function resolveOrigin(loc: string): Origin | null {
  if (isZip(loc)) {
    const z = G.zip3[loc.slice(0, 3)];
    if (!z) return null;
    const p = (zip5 as unknown as Record<string, LatLng>)[loc];
    return { at: p ?? [z[0], z[1]], state: z[2], label: loc, byState: false };
  }
  const s = G.state[loc];
  return s ? { at: [s[0], s[1]], state: loc, label: s[2], byState: true } : null;
}

export function miles(a: LatLng, b: LatLng): number {
  const r = Math.PI / 180;
  const h = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2;
  return 3959 * 2 * Math.asin(Math.sqrt(h));
}

export const placeAt = (place: string): LatLng | null => G.place[place] ?? null;
export const stateOf = (place: string) => place.match(/,\s*([A-Z]{2})$/)?.[1] ?? "";
export const stateName = (code: string) => US_STATES.find(([c]) => c === code)?.[1] ?? code;

export type Cand<T> = { item: T; rank: number; place: string; d: number | null; inState: boolean };

/** Clubs this close to a zip, but across the state line, fill the "Nearby, just over the border"
 *  section when "Anywhere in my state" finds fewer than 10 (Neil 2026-12-24). */
export const BORDER_MILES = 100;

/** Shared travel rule: keep what fits the travel answer, best-ranked first ("Close to home" with a zip:
 *  nearest first). "Anywhere" blends rank
 *  and distance. "local" tops up with the nearest others (marked as a longer drive) so there are 10.
 *  "state" (mode "state", the "Anywhere in my state" answer) keeps only in-state clubs; if there are
 *  fewer than 10 it adds clubs within BORDER_MILES of the zip in other states, flagged `border`
 *  (shown under "Nearby, just over the border"), and otherwise shows fewer. Mode "region" (college,
 *  HBCU: "In my region") keeps the old rule: in state, or within radius.region of the zip. */
export function pick<T>(cands: Cand<T>[], tr: Answers["tr"], o: Origin, n = 10, radius: { local: number; region: number } = { local: 60, region: 150 }, mode: "state" | "region" = "state"): (Cand<T> & { stretch: boolean; border: boolean })[] {
  const stateOnly = tr === "state" && mode === "state";
  // With only a state, "close to home" can't be measured: it means in the state.
  const fits = (c: Cand<T>) =>
    tr === "any" ? true : tr === "local" && !o.byState ? c.d !== null && c.d <= radius.local : stateOnly ? c.inState : c.inState || (!o.byState && c.d !== null && c.d <= radius.region);
  const score = (c: Cand<T>) => (tr === "any" ? c.rank + (c.d ?? 3000) / 60 : c.rank);
  // "Close to home" with a zip (Neil 2026-12-24, "they have to be near 27519"): nearest first; rank only breaks ties.
  const nearest = tr === "local" && !o.byState;
  const inside = cands.filter(fits).sort((a, b) => (nearest ? (a.d ?? 1e9) - (b.d ?? 1e9) || a.rank - b.rank : score(a) - score(b))).map((c) => ({ ...c, stretch: false, border: false }));
  if (stateOnly) {
    const near = o.byState ? [] : cands.filter((c) => !c.inState && c.d !== null && c.d <= BORDER_MILES).sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9) || a.rank - b.rank);
    return [...inside, ...near.map((c) => ({ ...c, stretch: false, border: true }))].slice(0, n);
  }
  const outside = cands.filter((c) => !fits(c)).sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9) || a.rank - b.rank);
  return [...inside, ...outside.map((c) => ({ ...c, stretch: true, border: false }))].slice(0, n);
}

export function distanceWhy(c: { d: number | null; inState: boolean; stretch: boolean; border?: boolean }, o: Origin): string {
  if (c.border && c.d !== null && !o.byState) return `Just over the state line: ${Math.round(c.d)} mi from ${o.label}`;
  if (o.byState || c.d === null) return c.inState ? `In ${stateName(o.state)}` : c.d === null ? "" : `Out of state (about ${Math.round(c.d / 50) * 50} mi)`;
  const mi = Math.round(c.d);
  if (mi < 15) return `Close to home (${mi} mi)`;
  return c.stretch ? `A longer drive: ${mi} mi from ${o.label}` : `${mi} mi from ${o.label}`;
}


/** A candidate from a "City, ST" place (rank: lower is better). */
export function candAt<T>(item: T, rank: number, place: string, o: Origin): Cand<T> {
  const at = placeAt(place);
  return { item, rank, place, d: at ? miles(o.at, at) : null, inState: stateOf(place) === o.state };
}

export const roundMiles = (d: number | null) => (d === null ? undefined : Math.round(d));
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
