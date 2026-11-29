import { readFile } from 'node:fs/promises';
import path from 'node:path';

// Rankings tables from National Youth Soccer Rankings (usysrankings.com), used with their permission.
// Refreshed weekly by scripts/rankings/fetch-usys.mjs.

export const AGES = ['u13', 'u14', 'u15', 'u16', 'u17', 'u19'] as const;
export const GENDERS = ['boys', 'girls'] as const;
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
