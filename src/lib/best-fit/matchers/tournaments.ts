// Best fit: youth soccer tournaments 2026-27 (src/data/tournaments.json, the same 249 events the
// pillar and /youth-tournaments/<slug> pages render).
import { TOURNAMENTS, isUs, tournamentLogo, tournamentPath, tournamentPlace, whenText, type Tournament } from "@/data/tournaments";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { miles, type Origin } from "../near";
import { uAge, type Answers, type Match } from "../shared";

const SEASONS: Record<string, number[]> = { spring: [3, 4, 5], summer: [6, 7, 8], fall: [9, 10, 11], winter: [12, 1, 2] };
const HOLIDAY = /memorial|labor day|presidents|easter|columbus|thanksgiving|whitsun|new year|christmas|holiday/i;
const LEAGUE_ONLY = /league only|league\/invite only/i;

/** Months the event runs in: its published start month, else every month named in "Apr-May". */
function months(t: Tournament): number[] {
  if (t.ds) return [Number(t.ds.slice(5, 7))];
  const names = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const hit = names.map((m, i) => (t.m.toLowerCase().includes(m) ? i + 1 : 0)).filter(Boolean);
  if (/spring/i.test(t.m)) hit.push(3, 4, 5);
  if (/fall|autumn/i.test(t.m)) hit.push(9, 10, 11);
  if (/summer/i.test(t.m)) hit.push(6, 7, 8);
  return hit.length ? hit : t.mi ? [t.mi] : [];
}

/** [youngest, oldest] U-age from "U8-U19", "13U-19U", "U13-U18/19"; null when not published. */
function ages(t: Tournament): [number, number] | null {
  const n = [...t.ag.matchAll(/\d{1,2}/g)].map((m) => Number(m[0])).filter((x) => x >= 5 && x <= 23);
  return n.length ? [Math.min(...n), Math.max(...n)] : null;
}

function genderOk(t: Tournament, g: Answers["g"]): boolean {
  if (!t.g) return true;
  if (g === "both") return /girl/i.test(t.g) && /boy/i.test(t.g) || /coed|both|all/i.test(t.g);
  return g === "girls" ? /girl/i.test(t.g) : /boy/i.test(t.g);
}

function typeOk(t: Tournament, lvl: string): boolean {
  if (lvl === "bracket") return t.t === "Major tournament" || t.t === "Holiday tournament";
  if (lvl === "showcase") return t.t === "College showcase" || (/showcase/i.test(t.f) && !LEAGUE_ONLY.test(t.f));
  if (lvl === "intl") return !isUs(t);
  if (lvl === "cup") return ["State cup", "National championship", "Regional championship"].includes(t.t);
  return true;
}

export function tournamentMatches(a: Answers, o: Origin): { matches: Match[]; notes: string[] } {
  const notes: string[] = [];
  const u = a.by ? uAge(a.by) : 0;
  const whenOk = (t: Tournament) => {
    if (a.wh === "holiday") return t.t === "Holiday tournament" || HOLIDAY.test(t.m);
    if (a.wh && SEASONS[a.wh]) return months(t).some((m) => SEASONS[a.wh as string].includes(m));
    return true;
  };
  const basic = TOURNAMENTS.filter((t) => {
    if (!genderOk(t, a.g)) return false;
    const r = ages(t);
    return !(u && r && (u < r[0] || u > r[1]));
  });
  const pool = basic.filter((t) => typeOk(t, a.lvl) && whenOk(t));
  // Fewer than 10: add the same kind of event in other months, then other kinds in the right months.
  const more = pool.length >= 10 ? [] : [...basic.filter((t) => typeOk(t, a.lvl) && !whenOk(t)), ...basic.filter((t) => !typeOk(t, a.lvl) && whenOk(t) && a.lvl !== "intl")];
  const dist = (t: Tournament) => (t.lat != null && t.lng != null ? miles(o.at, [t.lat, t.lng]) : null);
  const abroadOk = a.tr === "abroad" || a.lvl === "intl";
  const fits = (t: Tournament, d: number | null) => {
    if (!isUs(t)) return abroadOk;
    if (a.lvl === "intl") return false;
    if (a.tr === "abroad" || a.tr === "any") return true;
    if (o.byState) return t.st === o.state || (a.tr === "state" && d !== null && d <= 400);
    return d !== null && d <= (a.tr === "local" ? 120 : 400);
  };
  // Elite events first for showcases; league-only events last (tagged); then the drive.
  const score = (t: Tournament, d: number | null) =>
    (LEAGUE_ONLY.test(t.f) ? 5000 : 0) + (a.lvl === "showcase" && t.lv === "Elite" ? 0 : a.lvl === "showcase" ? 600 : 0) + (isUs(t) ? d ?? 2500 : 3000);
  const rows = pool.map((t) => ({ t, d: dist(t), other: false }));
  const inside = rows.filter((r) => fits(r.t, r.d)).sort((x, y) => score(x.t, x.d) - score(y.t, y.d));
  const outside = rows.filter((r) => !fits(r.t, r.d) && (isUs(r.t) || abroadOk)).sort((x, y) => score(x.t, x.d) - score(y.t, y.d));
  const extra = more.map((t) => ({ t, d: dist(t), other: true })).filter((r) => fits(r.t, r.d)).sort((x, y) => score(x.t, x.d) - score(y.t, y.d));
  outside.push(...extra);
  if (inside.length < 10) notes.push("Only a few events match everything, so we added the closest ones that match most of your answers.");

  const matches = [...inside.map((r) => ({ ...r, stretch: false })), ...outside.map((r) => ({ ...r, stretch: true }))].slice(0, 10).map(({ t, d, stretch, other }) => {
    const drive = !isUs(t) ? t.co : d === null ? "" : o.byState ? (t.st === o.state ? `In ${o.label}` : `About ${Math.round(d / 50) * 50} mi away`) : `${stretch && !other ? "A longer trip: " : ""}${Math.round(d)} mi from ${o.label}`;
    const chips = [t.t.replace(/ tournament$/, ""), t.lv || "", t.ag && !/check/i.test(t.ag) && t.ag.length <= 14 ? t.ag : ""].filter(Boolean);
    const why = [
      t.fee ? (/^\$[\d,]+(?:\s*[-–]\s*\$[\d,]+)?$/.test(t.fee.trim()) ? `${t.fee.trim()} per team` : `Team fee ${t.fee}`) : "",
      /^yes|^allowed/i.test(t.gp) ? "Guest players allowed" : "Guest players: check the rules",
      LEAGUE_ONLY.test(t.f) ? "League teams only" : "",
      other ? "Also worth a look" : "",
      drive,
    ].filter(Boolean).join(" · ");
    const logo = tournamentLogo(t.s);
    return { name: t.n, logo: logo ? `${MGP_ORIGIN}${logo}` : "", place: tournamentPlace(t), level: whenText(t), why, chips, href: `${MGP_ORIGIN}${tournamentPath(t.s)}`, miles: d === null || !isUs(t) ? undefined : Math.round(d) };
  });
  return { matches, notes };
}
