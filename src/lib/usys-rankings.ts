import { readFile } from 'node:fs/promises';
import path from 'node:path';

// Rankings tables from National Youth Soccer Rankings (usysrankings.com), used with their permission.
// Refreshed weekly by scripts/rankings/fetch-usys.mjs.

export const AGES = ['u13', 'u14', 'u15', 'u16', 'u17', 'u19'] as const;
export const GENDERS = ['boys', 'girls'] as const;
// Rows anyone can see on a national table; the rest needs a free account.
export const FREE_ROWS = 25;
export type Age = (typeof AGES)[number];
export type Gender = (typeof GENDERS)[number];

export interface RankedTeam {
  rank: number;
  move: number | null;
  isNew: boolean;
  id: string;
  name: string;
  club: string;
  state: string;
  w: number;
  l: number;
  t: number;
  sos: number | null;
  rating: number;
  logo: string | null;
}

export interface RankingsIndex {
  source: string;
  fetchedAt: string;
  updated: string | null;
  tables: Record<string, number>;
}

const DIR = path.join(process.cwd(), 'src', 'data', 'rankings', 'national');

export const isAge = (a: string): a is Age => (AGES as readonly string[]).includes(a);
export const isGender = (g: string): g is Gender => (GENDERS as readonly string[]).includes(g);
export const ageLabel = (a: Age) => a.toUpperCase();
export const genderLabel = (g: Gender) => (g === 'boys' ? 'Boys' : 'Girls');

export async function loadNational(gender: Gender, age: Age): Promise<RankedTeam[]> {
  return JSON.parse(await readFile(path.join(DIR, `${gender}-${age}.json`), 'utf8'));
}

export async function loadIndex(): Promise<RankingsIndex> {
  return JSON.parse(await readFile(path.join(DIR, 'index.json'), 'utf8'));
}

export interface TeamResult {
  date: string; res: string; ha: string; oppRank: number | null; oppId: string | null; opp: string; type: string; score: string;
}
export interface TeamDetail {
  logo: string | null; meta: string; name: string; club: string;
  nationalRank: number | null; move: number; stateRank: number | null;
  record: string | null; games: number | null; rating: number | null; sos: string | null;
  goals: string | null; goalDiff: string;
  results: TeamResult[]; resultsTotal: number;
  breakdown: { label: string; value: string; teamId: string | null }[];
  last5?: string[];
  splits: { label: string; record: string; games: number }[];
  history: { rank: number; date: string; label: string }[];
  leagueSlug: string | null; leagueName: string | null;
}

const TEAMS_DIR = path.join(process.cwd(), 'src', 'data', 'rankings', 'teams');
let idIndex: Map<string, string> | null = null;
const detailCache = new Map<string, Record<string, TeamDetail>>();

async function teamKey(id: string): Promise<string | null> {
  if (!idIndex) {
    const m = new Map<string, string>();
    for (const g of GENDERS) for (const a of AGES) {
      for (const t of await loadNational(g, a)) if (!m.has(t.id)) m.set(t.id, `${g}-${a}`);
    }
    idIndex = m;
  }
  return idIndex.get(id) ?? null;
}

export async function loadTeam(id: string): Promise<{ gender: Gender; age: Age; ranked: RankedTeam; detail: TeamDetail | null } | null> {
  const key = await teamKey(id);
  if (!key) return null;
  const [gender, age] = key.split('-') as [Gender, Age];
  const ranked = (await loadNational(gender, age)).find((t) => t.id === id)!;
  let details = detailCache.get(key);
  if (!details) {
    try { details = JSON.parse(await readFile(path.join(TEAMS_DIR, `${key}.json`), 'utf8')) as Record<string, TeamDetail>; }
    catch { details = {}; }
    detailCache.set(key, details);
  }
  return { gender, age, ranked, detail: details[id] ?? null };
}
