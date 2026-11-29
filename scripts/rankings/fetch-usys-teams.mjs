// Pulls every ranked team's detail page from usysrankings.com (used with their permission, Nov 2026)
// and saves them as src/data/rankings/teams/{gender}-{age}.json (object keyed by team id).
// Run after fetch-usys.mjs:  node scripts/rankings/fetch-usys-teams.mjs [--only boys-u14] [--limit 20]
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const BASE = 'https://usysrankings.com';
const NAT = path.join(process.cwd(), 'src', 'data', 'rankings', 'national');
const OUT = path.join(process.cwd(), 'src', 'data', 'rankings', 'teams');
const CONCURRENCY = 3;
const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const limit = args.includes('--limit') ? parseInt(args[args.indexOf('--limit') + 1], 10) : 0;

const dec = (s) => (s || '').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const txt = (s) => dec((s || '').replace(/<[^>]+>/g, ''));

function clean(html) {
  let s = html;
  const b = s.indexOf('<main'); const e = s.indexOf('</main>');
  const head = s.slice(s.indexOf('<section'), b);
  s = head + s.slice(b, e);
  return s.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/ (class|aria-hidden|loading|alt|id|aria-controls)="[^"]*"/g, '');
}

function parseTeam(html) {
  const s = clean(html);
  const t = {};
  t.logo = dec((s.match(/<img src="([^"]+)"/) || [])[1]) || null;
  const ps = [...s.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => m[1]);
  t.meta = txt(ps[0]);
  const h1 = s.match(/<h1>([\s\S]*?)<span>/);
  t.name = txt(h1 ? h1[1] : '');
  t.club = txt(ps[1]);
  // stat cards: <div><p>Label</p><p>Value</p><p>sub</p></div>
  const card = (label) => {
    const m = s.match(new RegExp(`<p>${label}</p><p>([\\s\\S]*?)</p>(?:<p>([\\s\\S]*?)</p>)?`));
    return m ? [txt(m[1]), m[2] ? m[2] : ''] : [null, ''];
  };
  const [nat, natSub] = card('National rank');
  t.nationalRank = nat ? parseInt(nat.replace('#', ''), 10) || null : null;
  const mv = (natSub.match(/aria-label="([^"]+)"/) || [])[1] || '';
  t.move = mv.startsWith('Up') ? parseInt(mv.slice(3), 10) : mv.startsWith('Down') ? -parseInt(mv.slice(5), 10) : 0;
  const [st] = card('State rank');
  t.stateRank = st ? parseInt(st.replace('#', ''), 10) || null : null;
  const [rec, recSub] = card('Record \\(W-L-T\\)');
  t.record = rec; t.games = parseInt(txt(recSub), 10) || null;
  t.rating = parseFloat(card('Rating')[0]) || null;
  t.sos = card('Strength of schedule')[0];
  const [goals, goalsSub] = card('Goals');
  t.goals = goals; t.goalDiff = txt(goalsSub);

  // results
  const ul = s.match(/<h2>Current ranking results<\/h2><ul>([\s\S]*?)<\/ul>/);
  t.results = ul ? [...ul[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => {
    const li = m[1];
    const spans = [...li.matchAll(/<span>([^<]*)<\/span>/g)].map((x) => dec(x[1]));
    const opp = li.match(/href="\/teams\/([0-9a-f-]+)">([^<]*)<\/a>/);
    const rk = li.match(/<span>#(\d+)<\/span>/);
    const ha = (li.match(/<span>(vs|at) /) || [])[1] || 'vs';
    const score = (li.match(/<span>(\d+–\d+)<\/span>\s*$/) || li.match(/<span>(\d+–\d+)<\/span>/) || [])[1] || '';
    const type = (li.match(/<\/a><span>([^<]*)<\/span>/) || [])[1] || '';
    return { date: spans[0], res: spans[1], ha, oppRank: rk ? +rk[1] : null, oppId: opp ? opp[1] : null, opp: opp ? dec(opp[2]) : txt(li.split(/vs |at /)[1] || ''), type: dec(type), score };
  }) : [];
  t.resultsTotal = parseInt((s.match(/(\d+) of (\d+) results/) || [])[2], 10) || t.results.length;

  // season breakdown
  const dl = s.match(/<h2>Season breakdown<\/h2><dl>([\s\S]*?)<\/dl>/);
  t.breakdown = [];
  if (dl) for (const m of dl[1].matchAll(/<dt>([^<]*)<\/dt><dd>([\s\S]*?)<\/dd>/g)) {
    const label = dec(m[1]);
    if (label === 'Last 5') t.last5 = [...m[2].matchAll(/<span>([WLT])<\/span>/g)].map((x) => x[1]);
    else {
      const a = m[2].match(/href="\/teams\/([0-9a-f-]+)">([^<]*)</);
      t.breakdown.push({ label, value: a ? dec(a[2]) : txt(m[2]), teamId: a ? a[1] : null });
    }
  }
  // splits
  const sp = s.match(/<h2>Record splits \(W-L-T\)<\/h2><ul>([\s\S]*?)<\/ul>/);
  t.splits = sp ? [...sp[1].matchAll(/<li><span>([^<]*)<\/span><span>([^<]*)<span>\((\d+)\)<\/span><\/span><\/li>/g)].map((m) => ({ label: dec(m[1]), record: m[2].trim(), games: +m[3] })) : [];
  // rank history
  const hi = s.match(/<h2>National rank history<\/h2><ol>([\s\S]*?)<\/ol>/);
  t.history = hi ? [...hi[1].matchAll(/<p>#(\d+)(?:<span>[^<]*<\/span>)?<\/p><time dateTime="([^"]+)">([^<]*)<\/time>/g)].map((m) => ({ rank: +m[1], date: m[2].slice(0, 10), label: m[3] })) : [];
  // league standings link -> league slug
  t.leagueSlug = (s.match(/href="\/leagues\/([a-z0-9-]+)\?age=/) || [])[1] || null;
  t.leagueName = (s.match(/<h2>([^<]*) — top standings<\/h2>/) || [])[1] ? dec(s.match(/<h2>([^<]*) — top standings<\/h2>/)[1]) : null;
  return t;
}

async function fetchTeam(id, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(`${BASE}/teams/${id}`, { headers: { 'User-Agent': 'SoccerNearMe rankings sync (with permission)' } });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(String(res.status));
      return parseTeam(await res.text());
    } catch (e) {
      if (i === tries - 1) { console.warn(`  ${id}: ${e.message}`); return null; }
      await new Promise((r) => setTimeout(r, 3000 * (i + 1)));
    }
  }
}

await mkdir(OUT, { recursive: true });
const index = JSON.parse(await readFile(path.join(NAT, 'index.json'), 'utf8'));
for (const key of Object.keys(index.tables)) {
  if (only && key !== only) continue;
  let teams = JSON.parse(await readFile(path.join(NAT, `${key}.json`), 'utf8'));
  if (limit) teams = teams.slice(0, limit);
  const out = {};
  let i = 0, done = 0, failed = 0;
  async function worker() {
    while (i < teams.length) {
      const t = teams[i++];
      const d = await fetchTeam(t.id);
      if (d) out[t.id] = d; else failed++;
      if (++done % 100 === 0) console.log(`  ${key}: ${done}/${teams.length}`);
      await new Promise((r) => setTimeout(r, 300));
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  await writeFile(path.join(OUT, `${key}.json`), JSON.stringify(out));
  console.log(`${key}: ${Object.keys(out).length} teams saved, ${failed} failed`);
}
