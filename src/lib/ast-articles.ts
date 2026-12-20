/**
 * Anytime Soccer Training blog posts, as short summaries for the /articles pages on
 * Soccer Near Me and MyGuestPlayers (Neil 2026-12-20: a short SEO version of every
 * article that sends people to the full post). Source: anytime-soccer.com's
 * /api/article-summaries feed, refreshed daily.
 */
export type AstArticle = {
  slug: string;
  title: string;
  excerpt: string;
  intro: string;
  headings: string[];
  /** Key points, when the article has no outline to show. */
  points?: string[];
  date: string;
  categories: string[];
  image: string | null;
  url: string;
};

const FEED = "https://www.anytime-soccer.com/api/article-summaries?v=5";

export async function getAstArticles(): Promise<AstArticle[]> {
  try {
    const res = await fetch(FEED, { next: { revalidate: 86400 } });
    if (!res.ok) return [];
    const data = (await res.json()) as { posts?: AstArticle[] };
    return data.posts ?? [];
  } catch {
    return [];
  }
}

export async function getAstArticle(slug: string): Promise<AstArticle | undefined> {
  return (await getAstArticles()).find((a) => a.slug === slug);
}

/** Full-article link, tagged so anytime-soccer.com analytics shows which site sent the reader. */
export function fullArticleUrl(a: AstArticle, site: "soccer-near-me" | "myguestplayers"): string {
  return `${a.url}?utm_source=${site}&utm_medium=referral&utm_campaign=article-summary`;
}

export function articleDateLabel(iso: string): string {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export function summaryDescription(a: AstArticle): string {
  const s = a.excerpt || a.intro;
  return s.length <= 155 ? s : s.slice(0, 152).replace(/\s+\S*$/, "") + "…";
}
