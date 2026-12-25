// myguestplayers.com/blog: guest play articles (Neil 2026-12-17) and, since the 2026-12-25 merge, the Soccer Near Me posts. The launch articles are
// Markdown files (src/content/mgp-blog); "Guest Play" posts in the shared blog table show too.
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getBlogPosts } from "@/lib/db";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { MgpBanner, MgpGuideCard } from "@/components/mgp/mgp-cards";
import { getMgpArticles, articleDate } from "@/lib/mgp-blog-posts";
import { MGP_ORIGIN, mgpOgImage } from "@/lib/mgp-metadata";
import { ResourceSearch, type ResourceItem } from "@/components/resource-search";
import { resourceText, uniqueValues } from "@/lib/resource-search-utils";

export const revalidate = 600;
const DESCRIPTION = "Guest playing tips for soccer families and teams: tournaments, showcases, paperwork, finding the right spots and training between events.";
// Paged (Neil 2026-12-24): 18 posts a page at /blog, /blog?page=2, ... Each page is its own canonical.
const PAGE_SIZE = 18;
const PINNED = "best-soccer-training-apps-2027";
type Props = { searchParams: Promise<{ page?: string | string[] }> };

/** "?page=3" -> 3; missing -> 1; anything that isn't a whole number >= 1 -> null. */
function pageParam(raw: string | string[] | undefined): number | null {
  if (raw === undefined) return 1;
  const v = Array.isArray(raw) ? raw[0] : raw;
  return /^[1-9]\d*$/.test(v) ? Number(v) : null;
}
const pageHref = (n: number) => (n <= 1 ? "/blog" : `/blog?page=${n}`);

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const n = pageParam((await searchParams).page) ?? 1;
  const title = n > 1 ? `Blog, Page ${n} | MyGuestPlayers` : "Blog | MyGuestPlayers";
  const url = `${MGP_ORIGIN}${pageHref(n)}`;
  const description = n > 1 ? `${DESCRIPTION} Page ${n}.` : DESCRIPTION;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "MyGuestPlayers", type: "website", images: [mgpOgImage("mgp", "home")] },
    twitter: { card: "summary_large_image", title, description, images: [{ url: mgpOgImage("mgp", "home").url, alt: mgpOgImage("mgp", "home").alt }] },
  };
}

type Card = { slug: string; title: string; excerpt?: string; date?: string; readTime?: string; category?: string; image?: string; imageAlt?: string; w?: number; h?: number };

export default async function MgpBlogPage({ searchParams }: Props) {
  const raw = (await searchParams).page;
  const page = pageParam(raw);
  if (page === null) notFound();
  if (raw !== undefined && page === 1) permanentRedirect("/blog");
  const articles = getMgpArticles();
  const fileSlugs = new Set(articles.map((a) => a.slug));
  // Guest Play posts plus the Soccer Near Me posts merged in on 2026-12-25 (getBlogPosts leaves out the retired ones).
  const dbPosts = (await getBlogPosts().catch(() => [])).filter((p) => !fileSlugs.has(p.slug));
  const cards: Card[] = [
    ...articles.map((a) => ({ slug: a.slug, title: a.title, excerpt: a.excerpt, date: articleDate(a.date), readTime: a.readTime, category: a.category, image: a.image, imageAlt: a.imageAlt, w: a.imageWidth, h: a.imageHeight })),
    ...dbPosts.map((p) => ({ slug: p.slug, title: p.title, excerpt: p.excerpt, date: p.date, readTime: p.readTime, image: p.coverImage, imageAlt: "" })),
  ];
  // Newest first by date for every post, launch guides included (Neil 2026-12-24).
  // Same-day posts keep their order (blog-table posts are already newest-created first).
  const when = (d?: string) => { const t = d ? Date.parse(d) : NaN; return Number.isNaN(t) ? 0 : t; };
  // Except the training apps post, which always stays first on page 1 (Neil 2026-12-24).
  cards.sort((a, b) => Number(b.slug === PINNED) - Number(a.slug === PINNED) || when(b.date) - when(a.date));
  const pages = Math.max(1, Math.ceil(cards.length / PAGE_SIZE));
  if (page > pages) notFound();
  const shown = cards.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  // Search + topic filter over every post (Neil 2026-12-25); the paged list below stays the server-rendered default.
  const searchItems: ResourceItem[] = cards.map((c) => ({
    id: c.slug, href: `/blog/${c.slug}`, title: c.title, excerpt: c.excerpt, image: c.image, kind: c.category,
    meta: [c.date, c.readTime && `${c.readTime} read`].filter(Boolean).join(" · ") || undefined,
    text: resourceText(c.title, c.excerpt, c.category), values: { topic: c.category ? [c.category] : [] },
  }));
  const topics = uniqueValues(cards.map((c) => c.category));
  const searchFilters = topics.length >= 2 ? [{ key: "topic", label: "Topic", allLabel: "All topics", options: topics }] : [];
  return (
    <MgpPage bare>
      <MgpBanner title={page > 1 ? `Blog: Page ${page}` : "Blog"} text="Guest playing tips for soccer families and teams." />
      <div className="mg-wrap mg-page">
        {cards.length === 0 ? (
          <p className="mg-subline">New articles are on the way.</p>
        ) : (
          <ResourceSearch items={searchItems} filters={searchFilters} noun="article" nounPlural="articles" placeholder="Search articles" className="mb-2">
            <ul className="mg-cards">
              {shown.map((c, i) => (
                <MgpGuideCard key={c.slug} eager={page === 1 && i < 3}
                  g={{ slug: c.slug, title: c.title, excerpt: c.excerpt, category: c.category, image: c.image, imageAlt: c.imageAlt, w: c.w, h: c.h,
                    footer: [c.date, c.readTime && `${c.readTime} read`].filter(Boolean).join(" · ") || undefined }} />
              ))}
            </ul>
            {pages > 1 && <Pager page={page} pages={pages} />}
          </ResourceSearch>
        )}
        <p className="mt-8 text-center">
          <a href="/articles" className="font-bold text-[#dc373e]">More soccer articles for parents and players →</a>
        </p>
      </div>
    </MgpPage>
  );
}

/** 1 … 4 5 [6] 7 8 … 10: first, last and two either side of the current page. */
function pageList(page: number, pages: number): (number | "gap")[] {
  const out: (number | "gap")[] = [];
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 2) out.push(n);
    else if (out[out.length - 1] !== "gap") out.push("gap");
  }
  return out;
}

function Pager({ page, pages }: { page: number; pages: number }) {
  return (
    <nav className="mg-pager" aria-label="Blog pages">
      {page > 1 ? <a className="mg-pg mg-pg-step" href={pageHref(page - 1)} rel="prev">‹ Prev</a> : <span className="mg-pg mg-pg-step" aria-disabled="true">‹ Prev</span>}
      <ol>
        {pageList(page, pages).map((n, i) =>
          n === "gap" ? (
            <li key={`g${i}`} className="mg-pg-gap" aria-hidden="true">…</li>
          ) : (
            <li key={n}>
              {n === page ? <span className="mg-pg mg-pg-on" aria-current="page">{n}</span> : <a className="mg-pg" href={pageHref(n)} aria-label={`Page ${n}`}>{n}</a>}
            </li>
          ),
        )}
      </ol>
      {page < pages ? <a className="mg-pg mg-pg-step" href={pageHref(page + 1)} rel="next">Next ›</a> : <span className="mg-pg mg-pg-step" aria-disabled="true">Next ›</span>}
    </nav>
  );
}
