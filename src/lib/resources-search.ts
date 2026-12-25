// Search inside the Resources pages (Neil 2026-12-25): one list of everything the /resources hub links to
// (trainers, books, podcasts, channels, pages, groups, blogs, gear, ebooks, services, photo/video, training
// apps, free resources, blog posts, articles), searched by the hub's search box via /api/resources/search.
// Pure functions only (no database), so the tests can run them: src/lib/resources-search.test.ts.
// The server side that loads the listings is src/lib/resources-search-index.ts.

export type ResourceHit = {
  title: string;
  /** Short type label, e.g. "Trainer", "Book", "Podcast". */
  type: string;
  /** One short line: city/state, author/host or category. */
  line: string;
  href: string;
  external?: boolean;
};

/** One searchable item: the hit plus the text it is matched on. */
export type ResourceEntry = ResourceHit & {
  /** Lower-cased title (+ person name), the strongest match. */
  name: string;
  /** Lower-cased type label, line, category and a slice of the description. */
  rest: string;
};

/** Longest search text accepted; anything longer is cut. */
export const MAX_QUERY = 60;
/** Most results returned. */
export const MAX_RESULTS = 20;
const MAX_WORDS = 6;
const DESCRIPTION_CHARS = 400;

const clean = (s: string | null | undefined) => (s || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

/** "Cary", "NC" -> "Cary, NC"; missing parts are skipped. */
export function placeLine(city?: string | null, state?: string | null): string {
  return [clean(city), clean(state)].filter(Boolean).join(", ");
}

/** Builds a search entry. `person` (author, host, owner...) is matched as strongly as the title. */
export function makeEntry(e: {
  title: string; type: string; href: string; line?: string; person?: string | null; category?: string | null;
  description?: string | null; external?: boolean;
}): ResourceEntry {
  const title = clean(e.title);
  const line = clean(e.line);
  return {
    title, type: e.type, line, href: e.href, ...(e.external ? { external: true } : {}),
    name: `${title} ${clean(e.person)}`.toLowerCase(),
    rest: `${e.type} ${line} ${clean(e.category)} ${clean(e.description).slice(0, DESCRIPTION_CHARS)}`.toLowerCase(),
  };
}

/** The words to look for: lower-cased, length-capped, punctuation-trimmed, at most 6. */
export function queryWords(q: string | null | undefined): string[] {
  const words = (q || "").slice(0, MAX_QUERY).toLowerCase()
    .split(/\s+/).map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")).filter(Boolean);
  return [...new Set(words)].slice(0, MAX_WORDS);
}

/** Every word must appear somewhere; title/name matches rank first, then words at the start of the title. */
export function searchResources(entries: ResourceEntry[], q: string | null | undefined, limit = MAX_RESULTS): ResourceHit[] {
  const words = queryWords(q);
  if (!words.length || words.join("").length < 2) return [];
  const phrase = words.join(" ");
  const scored: { e: ResourceEntry; score: number; i: number }[] = [];
  entries.forEach((e, i) => {
    let score = 0;
    for (const w of words) {
      if (e.name.includes(w)) score += e.name.startsWith(w) || e.name.includes(` ${w}`) ? 3 : 2;
      else if (e.rest.includes(w)) score += 1;
      else return;
    }
    if (e.name.startsWith(phrase)) score += 4;
    else if (e.name.includes(phrase)) score += 2;
    scored.push({ e, score, i });
  });
  scored.sort((a, b) => b.score - a.score || a.i - b.i);
  const seen = new Set<string>();
  const out: ResourceHit[] = [];
  for (const { e } of scored) {
    if (seen.has(e.href)) continue;
    seen.add(e.href);
    out.push({ title: e.title, type: e.type, line: e.line, href: e.href, ...(e.external ? { external: true } : {}) });
    if (out.length >= limit) break;
  }
  return out;
}
