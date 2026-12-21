// "You may also like" for every blog post on Soccer Near Me and MyGuestPlayers (Neil 2026-12-21):
// one Inside Scoop podcast episode, two related articles and one free resource, picked by topic and
// audience, each with the exact thumbnail its source listing uses.
//
// Episodes and resources come from anytime-soccer.com (/podcast and /free-resource-hub), snapshotted
// into src/data/blog-recs.json. Articles come from the site's own posts; when a site has fewer than
// two related posts with a thumbnail, the other site fills the gap.
import recs from "@/data/blog-recs.json";

export type Rec = { kind: "Podcast" | "Article" | "Free resource"; title: string; href: string; image: string; external: boolean };
export type ArticleCandidate = { slug: string; title: string; excerpt?: string; category?: string; image?: string | null; href: string; external?: boolean };

type Episode = { id: string; title: string; summary: string; date: string; url: string; image: string };
type Resource = { id: string; title: string; desc: string; url: string; image: string; imageAlt: string; audience: string[]; tags: string };

const STOP = new Set(
  "the a an and or for with your you our are is to of in on at by from how what why when who which this that these those it its be can do does did will would should could about into than then them they their there here more most best guide complete parents parent soccer youth kids child children player players 2025 2026 2027 every all any not but get got have has just like make one two three four five ten top things".split(" "),
);

export function words(s: string): string[] {
  return (s || "").toLowerCase().replace(/&[a-z#0-9]+;/g, " ").replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
}

function score(topic: Map<string, number>, text: string): number {
  let s = 0;
  const seen = new Set<string>();
  for (const w of words(text)) {
    if (seen.has(w)) continue;
    seen.add(w);
    s += topic.get(w) ?? 0;
  }
  return s;
}

/** Topic weights: title words count three times, category twice, headings/excerpt once. */
export function topicOf(parts: { title: string; category?: string; extra?: string }): Map<string, number> {
  const t = new Map<string, number>();
  const add = (s: string | undefined, w: number) => words(s || "").forEach((x) => t.set(x, Math.max(t.get(x) ?? 0, w)));
  add(parts.extra, 1);
  add(parts.category, 2);
  add(parts.title, 3);
  return t;
}

const EPISODES = (recs.episodes as Episode[]).filter((e) => e.image && e.url);
const RESOURCES = (recs.resources as Resource[]).filter((r) => r.image && r.url);

export function pickEpisode(topic: Map<string, number>): Episode {
  let best = EPISODES[0];
  let bestScore = -1;
  for (const e of EPISODES) {
    // Small preference for artwork hosted on anytime-soccer.com (optimized WebP) over the 3000px originals.
    const s = score(topic, `${e.title} ${e.title} ${e.summary}`) + (e.image.includes("anytime-soccer.com/") ? 0.5 : 0);
    if (s > bestScore) { best = e; bestScore = s; } // ties keep the newer episode (list is newest first)
  }
  return best;
}

export function pickResource(topic: Map<string, number>, audience: "parents" | "coaches" | "players"): Resource {
  let best = RESOURCES[0];
  let bestScore = -1;
  for (const r of RESOURCES) {
    const s = score(topic, `${r.title} ${r.title} ${r.desc} ${r.tags}`) + (r.audience.includes(audience) ? 1.5 : 0);
    if (s > bestScore) { best = r; bestScore = s; }
  }
  return best;
}

export function pickArticles(topic: Map<string, number>, currentSlug: string, primary: ArticleCandidate[], backup: ArticleCandidate[], category?: string): ArticleCandidate[] {
  const rank = (list: ArticleCandidate[]) =>
    list
      .filter((a) => a.slug !== currentSlug && a.image)
      .map((a, i) => ({ a, s: score(topic, `${a.title} ${a.title} ${a.excerpt ?? ""}`) + (category && a.category === category ? 2 : 0) - i * 0.001 }))
      .sort((x, y) => y.s - x.s)
      .map((x) => x.a);
  const out: ArticleCandidate[] = [];
  const seen = new Set<string>();
  for (const a of [...rank(primary), ...rank(backup)]) {
    const key = a.title.toLowerCase().replace(/[^a-z0-9]+/g, "");
    // Skip duplicates, and a second article showing the very same thumbnail.
    if (seen.has(key) || seen.has(a.href) || seen.has(a.image as string)) continue;
    seen.add(key);
    seen.add(a.href);
    seen.add(a.image as string);
    out.push(a);
    if (out.length === 2) break;
  }
  return out;
}

export function buildRecommendations(input: {
  title: string;
  category?: string;
  extra?: string;
  currentSlug: string;
  audience: "parents" | "coaches" | "players";
  primary: ArticleCandidate[];
  backup: ArticleCandidate[];
}): Rec[] {
  const topic = topicOf(input);
  const ep = pickEpisode(topic);
  const res = pickResource(topic, input.audience);
  const arts = pickArticles(topic, input.currentSlug, input.primary, input.backup, input.category);
  return [
    { kind: "Podcast", title: ep.title, href: ep.url, image: ep.image, external: true },
    ...arts.map((a) => ({ kind: "Article" as const, title: a.title, href: a.href, image: a.image as string, external: !!a.external })),
    { kind: "Free resource", title: res.title, href: res.url, image: res.image, external: true },
  ];
}
