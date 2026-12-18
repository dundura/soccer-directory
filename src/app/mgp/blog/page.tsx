// myguestplayers.com/blog: guest play articles (Neil 2026-12-17). The launch articles are
// Markdown files (src/content/mgp-blog); "Guest Play" posts in the shared blog table show too.
import type { Metadata } from "next";
import { getBlogPosts } from "@/lib/db";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { MGP_BLOG_CATEGORY } from "@/lib/mgp-blog";
import { getMgpArticles, articleDate } from "@/lib/mgp-blog-posts";
import { MGP_ORIGIN, mgpOgImage } from "@/lib/mgp-metadata";

export const revalidate = 600;
const DESCRIPTION = "Guest playing tips for soccer families and teams: tournaments, showcases, paperwork, finding the right spots and training between events.";
export const metadata: Metadata = {
  title: { absolute: "Blog | MyGuestPlayers" },
  description: DESCRIPTION,
  alternates: { canonical: `${MGP_ORIGIN}/blog` },
  openGraph: { title: "Blog | MyGuestPlayers", description: DESCRIPTION, url: `${MGP_ORIGIN}/blog`, siteName: "MyGuestPlayers", type: "website", images: [mgpOgImage("mgp", "home")] },
  twitter: { card: "summary_large_image", title: "Blog | MyGuestPlayers", description: DESCRIPTION, images: [{ url: mgpOgImage("mgp", "home").url, alt: mgpOgImage("mgp", "home").alt }] },
};

type Card = { slug: string; title: string; excerpt?: string; date?: string; readTime?: string; category?: string; image?: string; imageAlt?: string; w?: number; h?: number };

export default async function MgpBlogPage() {
  const articles = getMgpArticles();
  const fileSlugs = new Set(articles.map((a) => a.slug));
  const dbPosts = (await getBlogPosts().catch(() => [])).filter((p) => p.category === MGP_BLOG_CATEGORY && !fileSlugs.has(p.slug));
  const cards: Card[] = [
    ...articles.map((a) => ({ slug: a.slug, title: a.title, excerpt: a.excerpt, date: articleDate(a.date), readTime: a.readTime, category: a.category, image: a.image, imageAlt: a.imageAlt, w: a.imageWidth, h: a.imageHeight })),
    ...dbPosts.map((p) => ({ slug: p.slug, title: p.title, excerpt: p.excerpt, date: p.date, readTime: p.readTime, image: p.coverImage, imageAlt: "" })),
  ];
  return (
    <MgpPage width="wide">
      <h1 className="text-3xl sm:text-[42px] font-extrabold tracking-tight text-primary">Blog</h1>
      <p className="mt-1 text-lg text-primary">Guest playing tips for soccer families and teams.</p>
      <div aria-hidden="true" className="mt-3 h-1 w-[60px] rounded bg-accent" />
      {cards.length === 0 ? (
        <p className="mt-8 text-muted">New articles are on the way.</p>
      ) : (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c, i) => (
            <li key={c.slug} className="flex">
              <a href={`/blog/${c.slug}`} className="group flex w-full flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white transition-shadow hover:shadow-lg">
                {c.image && (
                  <img src={c.image} alt={c.imageAlt || ""} width={c.w || 1200} height={c.h || 800} loading={i < 3 ? "eager" : "lazy"} decoding="async"
                    sizes="(min-width: 1024px) 460px, (min-width: 640px) 50vw, 100vw" className="aspect-[16/9] w-full object-cover" /* 16:9 so wide headers are not cut (Neil, 2026-12-17) */ />
                )}
                <span className="flex flex-1 flex-col p-5">
                  {c.category && <span className="text-[13px] font-bold uppercase tracking-wide text-accent">{c.category}</span>}
                  <span className="mt-1 block text-xl font-bold leading-snug text-primary group-hover:text-accent">{c.title}</span>
                  {c.excerpt && <span className="mt-2 block text-[15px] leading-relaxed text-gray-600 line-clamp-3">{c.excerpt}</span>}
                  <span className="mt-auto pt-3 block text-[14px] text-muted">{[c.date, c.readTime && `${c.readTime} read`].filter(Boolean).join(" · ")}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </MgpPage>
  );
}
