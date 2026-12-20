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
};

export type PickCategory = { id: string; title: string; icon: string };

export const PICKS = data.products as Pick[];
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
    .sort((a, b) => b.score - a.score || (b.p.image ? 1 : 0) - (a.p.image ? 1 : 0))
    .forEach((x) => add(x.p));

  const top = PICKS.filter((p) => p.top);
  const start = hash(seed);
  for (let i = 0; i < top.length && out.length < n; i++) add(top[(start + i) % top.length]);
  for (let i = 0; out.length < n && i < PICKS.length; i++) add(PICKS[(start + i * 7) % PICKS.length]);
  return out;
}
