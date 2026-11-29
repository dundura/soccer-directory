// Pulls the national rankings tables from usysrankings.com (used with their permission, Nov 2026)
// and saves them as JSON in src/data/rankings/national/. Run: node scripts/rankings/fetch-usys.mjs
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const BASE = 'https://usysrankings.com';
const AGES = ['u13', 'u14', 'u15', 'u16', 'u17', 'u19'];
const GENDERS = ['boys', 'girls'];
const OUT = path.join(process.cwd(), 'src', 'data', 'rankings', 'national');

const strip = (s) => s.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<!-- -->/g, '');
const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').trim();

function parse(html) {
  const s = strip(html);
  const updated = (s.match(/Rankings updated ([^<]+)</) || [])[1]?.trim() || null;
  const rows = s.split('<div role="rowgroup"').slice(1);
  const teams = [];
  for (const r of rows) {
    const rank = parseInt((r.match(/font-display text-2xl leading-none">(\d+)</) || [])[1], 10);
    const link = r.match(/href="\/teams\/([0-9a-f-]+)">([^<]*)<\/a>/);
    if (!rank || !link) continue;
    const mv = (r.match(/aria-label="(No change|Up \d+|Down \d+|New[^"]*)"/) || [])[1] || '';
    const move = mv.startsWith('Up') ? parseInt(mv.slice(3), 10) : mv.startsWith('Down') ? -parseInt(mv.slice(5), 10) : mv.startsWith('New') ? null : 0;
    const logo = (r.match(/<img src="([^"]+)"/) || [])[1]?.replace(/&amp;/g, '&') || null;
    const club = text((r.match(/block truncate text-\[12px\] text-muted-foreground">([^<]*)</) || [])[1] || '');
    const state = text((r.match(/text-muted-foreground md:flex">([^<]*)</) || [])[1] || '');
    const wlt = (r.match(/hidden font-mono text-\[12px\] md:block">(\d+)-(\d+)-(\d+)</) || []).slice(1).map(Number);
    const sos = (r.match(/text-muted-foreground md:block">([.\d]+)</) || [])[1] || null;
    const rating = parseFloat((r.match(/tabular-nums">([\d.]+)</) || [])[1]);
    teams.push({ rank, move, isNew: mv.startsWith('New'), id: link[1], name: text(link[2]), club, state, w: wlt[0] ?? 0, l: wlt[1] ?? 0, t: wlt[2] ?? 0, sos: sos ? parseFloat(sos) : null, rating, logo });
  }
  return { updated, teams };
}

await mkdir(OUT, { recursive: true });
const index = { source: 'National Youth Soccer Rankings (usysrankings.com)', fetchedAt: new Date().toISOString(), updated: null, tables: {} };
for (const g of GENDERS) {
  for (const age of AGES) {
    const url = `${BASE}/national?age=${age}&g=${g}&top=0`;
    const res = await fetch(url, { headers: { 'User-Agent': 'SoccerNearMe rankings sync (with permission)' } });
    if (!res.ok) throw new Error(`${url} -> ${res.status}`);
    const { updated, teams } = parse(await res.text());
    if (teams.length < 50) throw new Error(`${url}: only ${teams.length} teams parsed, page layout may have changed`);
    index.updated = index.updated || updated;
    index.tables[`${g}-${age}`] = teams.length;
    await writeFile(path.join(OUT, `${g}-${age}.json`), JSON.stringify(teams));
    console.log(`${g} ${age}: ${teams.length} teams`);
    await new Promise((r) => setTimeout(r, 1500));
  }
}
await writeFile(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
console.log('updated:', index.updated);
