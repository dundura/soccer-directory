// Preview of myguestplayers.com/top-soccer-clubs: per state, club count, top 5 and the region sections.
// Read-only (rankings JSON + read-only DB queries). Run from the repo root:
//   npx tsx --env-file=<path to .env.local> scripts/top-clubs-preview.mts [out.txt] [--cities]
// --cities also lists, per state, the cities of clubs that are in no region (to grow the region map).
import fs from "node:fs";
import { buildTopClubs, getTopClubsByState, tableLabel, type TopClub } from "../src/lib/top-clubs";
import { CLUB_REGIONS, MIN_REGION_CLUBS } from "../src/data/top-club-regions";

const args = process.argv.slice(2);
const outFile = args.find((a) => !a.startsWith("--"));
const cities = args.includes("--cities");

const row = (c: TopClub, i: number) =>
  `  ${String(i + 1).padStart(2)}. ${c.name}${c.localPick ? " [Local pick]" : ""} | ${c.city || "city ?"} | ${c.leagues.join(", ") || "-"} | ` +
  (c.ranked ? `${c.ranked} ranked (${c.boys}B/${c.girls}G), best No. ${c.best} ${tableLabel(c.bestTable)}` : "no ranked teams") +
  `${c.crest ? "" : " | NO LOGO"}`;

const states = await getTopClubsByState();
const lines: string[] = [];
lines.push(`Top soccer clubs by state - preview (${new Date().toISOString().slice(0, 10)})`);
lines.push(`One page: myguestplayers.com/top-soccer-clubs (a section per state, region subsections inside).`);
const withRegions = states.flatMap((s) => s.regions.map((r) => `${s.slug}#${r.anchor}`));
lines.push(`States: ${states.length} | states with ranked clubs: ${states.filter((s) => s.rankedClubs).length} | region sections: ${withRegions.length}`);
lines.push("");
for (const s of states) {
  lines.push(`${s.name} (#${s.slug}): ${s.rankedClubs} ranked clubs, ${s.totalClubs} clubs listed in all`);
  s.clubs.slice(0, 5).forEach((c, i) => lines.push(row(c, i)));
  for (const r of s.regions) lines.push(`  Region: ${r.name} (#${r.anchor}) - ${r.total} clubs; top: ${r.clubs.slice(0, 3).map((c) => c.name).join("; ")}`);
  lines.push("");
}
lines.push(`REGION MAP (a region shows with ${MIN_REGION_CLUBS}+ clubs; * = shown now)`);
for (const [st, rs] of Object.entries(CLUB_REGIONS)) {
  const shown = new Set(states.find((s) => s.code === st)?.regions.map((r) => r.slug));
  for (const r of rs) lines.push(`  ${st} ${shown.has(r.slug) ? "*" : " "} ${r.name}: ${r.cities.join(", ")}`);
}
lines.push("");
if (cities) {
  // Every listed club's city that is not in a region yet (all clubs, not only the top rows).
  lines.push("UNPLACED CITIES (state: city clubs)");
  const all = await buildTopClubs();
  const m = new Map<string, Map<string, number>>();
  for (const c of all) if (!c.region && c.city) {
    const s = m.get(c.state) || new Map<string, number>();
    s.set(c.city, (s.get(c.city) || 0) + 1);
    m.set(c.state, s);
  }
  for (const [st, cs] of [...m].sort()) lines.push(`${st}: ${[...cs].sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${n}`).join(", ")}`);
  lines.push(`Clubs with no city: ${all.filter((c) => !c.city).length} of ${all.length}`);
}
const text = lines.join("\n");
if (outFile) fs.writeFileSync(outFile, text);
console.log(text);
