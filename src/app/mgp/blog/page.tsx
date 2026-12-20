// myguestplayers.com/blog: guest play articles (Neil 2026-12-17). The launch articles are
// Markdown files (src/content/mgp-blog); "Guest Play" posts in the shared blog table show too.
import type { Metadata } from "next";
import { getBlogPosts } from "@/lib/db";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { MgpBanner, MgpGuideCard } from "@/components/mgp/mgp-cards";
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
    <MgpPage bare>
      <MgpBanner title="Blog" text="Guest playing tips for soccer families and teams." />
      <div className="mg-wrap mg-page">
        {cards.length === 0 ? (
          <p className="mg-subline">New articles are on the way.</p>
        ) : (
          <ul className="mg-cards">
            {cards.map((c, i) => (
              <MgpGuideCard key={c.slug} eager={i < 3}
                g={{ slug: c.slug, title: c.title, excerpt: c.excerpt, category: c.category, image: c.image, imageAlt: c.imageAlt, w: c.w, h: c.h,
                  footer: [c.date, c.readTime && `${c.readTime} read`].filter(Boolean).join(" · ") || undefined }} />
            ))}
          </ul>
        )}
        <p className="mt-8 text-center">
          <a href="/articles" className="font-bold text-[#dc373e]">More soccer articles for parents and players →</a>
        </p>
      </div>
    </MgpPage>
  );
}
