import data from '@/data/amazon-picks.json';

/**
 * The 100 Amazon products we recommend, shared by the blog gear box and (later)
 * Our Picks. The same file lives in anytime-soccer-training (blog gear box) and
 * here for every Soccer Near Me and MyGuestPlayers page, so keep the two in step.
 *
 * Products with an amzn.to link and our own image use those. The rest link to
 * an Amazon search tagged with our Associates ID: still a valid affiliate link,
 * and it can't go dead when a listing is pulled. When Creators API access opens
 * up, these get swapped for direct product links and official images.
 */

export type Pick = {
  name: string;
  cat: string;
  q: string;
  why: string;
  best: string;
  kw: string[];
  href?: string;
  image?: string;
  top?: boolean;
  own?: boolean;
  icon?: string;
  stock?: boolean; // image is an Editor's Pick stock photo, not the product
};

export type PickCategory = { id: string; title: string; icon: string };

// Editor's Pick stock photos (Neil, 2026-12-20) for products that have no photo of their own,
// matched to the category and given out in catalog order so a category doesn't repeat a photo.
// Absolute URLs, so Soccer Near Me / MyGuestPlayers (which share this file) load them too.
const STOCK_BASE = 'https://www.anytime-soccer.com/picks/stock/';
const STOCK: Record<string, string[]> = {
  training: ['19-cone-drills.webp', '40-rec-practice.webp', '03-driveway-drills.webp', '20-street-footwork.webp', '48-change-of-direction.webp', '31-turf-turn.webp', '45-close-control.webp', '13-garden-ball-control.webp', '33-shielding.webp', '47-team-practice.webp', '32-passing-practice.webp', '25-loose-ball.webp', '01-match-day.webp', '02-beating-a-defender.webp'],
  footwear: ['04-sprint-duel.webp', '02-beating-a-defender.webp', '33-shielding.webp', '32-passing-practice.webp', '48-change-of-direction.webp', '31-turf-turn.webp', '47-team-practice.webp', '24-corner-kick.webp', '01-match-day.webp', '41-shooting-practice.webp'],
  fitness: ['30-floodlit-training.webp', '50-sunset-training.webp', '29-garage-with-dad.webp', '18-thigh-juggling.webp', '36-mountain-pitch.webp', '04-sprint-duel.webp', '10-backyard-with-dad.webp', '11-park-with-mom.webp', '23-rainy-match.webp', '46-autumn-match.webp'],
  books: ['10-backyard-with-dad.webp', '11-park-with-mom.webp', '12-sisters-at-play.webp', '38-first-kicks.webp', '39-chasing-the-ball.webp', '29-garage-with-dad.webp', '50-sunset-training.webp', '13-garden-ball-control.webp', '27-living-room-training.webp', '22-goal-celebration.webp'],
  bags: ['46-autumn-match.webp', '22-goal-celebration.webp', '23-rainy-match.webp', '37-city-park.webp', '47-team-practice.webp', '35-street-game.webp', '34-beach-soccer.webp', '49-rooftop-game.webp', '25-loose-ball.webp'],
  indoor: ['06-futsal-dribble.webp', '07-indoor-pass.webp', '08-gym-footwork.webp', '09-futsal-duel.webp', '27-living-room-training.webp', '28-basement-soccer.webp', '42-indoor-arena.webp', '43-court-match.webp'],
  keeper: ['05-goalkeeper-catch.webp', '14-diving-save.webp', '15-keeper-distribution.webp', '16-ready-position.webp', '17-secure-catch.webp', '44-indoor-save.webp', '41-shooting-practice.webp', '24-corner-kick.webp'],
  goals: ['21-wall-passing.webp', '26-garage-game.webp', '41-shooting-practice.webp', '01-match-day.webp', '22-goal-celebration.webp', '24-corner-kick.webp'],
  tech: ['30-floodlit-training.webp', '49-rooftop-game.webp', '37-city-park.webp', '35-street-game.webp', '34-beach-soccer.webp'],
  balls: ['38-first-kicks.webp', '39-chasing-the-ball.webp', '13-garden-ball-control.webp', '10-backyard-with-dad.webp', '12-sisters-at-play.webp', '18-thigh-juggling.webp'],
};
const STOCK_ALL = Object.values(STOCK).flat();

export const PICKS = (data.products as Pick[]).map((p, i, all) => {
  if (p.image) return p;
  const pool = STOCK[p.cat] ?? STOCK_ALL;
  const n = all.slice(0, i).filter((q) => q.cat === p.cat && !q.image).length;
  return { ...p, image: STOCK_BASE + pool[n % pool.length], stock: true };
});
export const PICK_CATEGORIES = data.categories as PickCategory[];
export const AMAZON_TAG = data.tag;

export function pickHref(p: Pick): string {
  return p.href ?? `https://www.amazon.com/s?k=${encodeURIComponent(p.q)}&tag=${AMAZON_TAG}`;
}

export function pickIcon(p: Pick): string {
  return p.icon ?? PICK_CATEGORIES.find((c) => c.id === p.cat)?.icon ?? '⚽';
}

export function isAmazon(p: Pick): boolean {
  return !p.own;
}

// Small stable hash so the same page always shows the same fill-ins (no
// hydration mismatch, no reshuffle on every visit) while different pages vary.
function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * Picks `n` products for a page: the best keyword matches for the text first,
 * then the starter kit (ball, cones, goals, rebounder) as the fallback that
 * suits any player training at home, then a seeded spread across categories.
 */
export function pickFor(text: string, n = 3, seed = text): Pick[] {
  const hay = text.toLowerCase();
  const out: Pick[] = [];
  const add = (p: Pick) => {
    if (out.length < n && !out.includes(p)) out.push(p);
  };

  PICKS.map((p) => ({ p, score: p.kw.reduce((s, k) => (hay.includes(k) ? s + 1 : s), 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (b.p.image && !b.p.stock ? 1 : 0) - (a.p.image && !a.p.stock ? 1 : 0))
    .forEach((x) => add(x.p));

  const top = PICKS.filter((p) => p.top);
  const start = hash(seed);
  for (let i = 0; i < top.length && out.length < n; i++) add(top[(start + i) % top.length]);
  for (let i = 0; out.length < n && i < PICKS.length; i++) add(PICKS[(start + i * 7) % PICKS.length]);
  return out;
}
