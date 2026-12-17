// myguestplayers.com/sitemap.xml (rewritten here by host in next.config.ts). Before this the
// shared sitemap.ts answered on both hosts and listed only soccer-near-me.com URLs.
import { getBlogPosts } from "@/lib/db";
import { MGP_BLOG_CATEGORY } from "@/lib/mgp-blog";
import { getMgpArticles } from "@/lib/mgp-blog-posts";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";

export const revalidate = 3600;

export async function GET() {
  const articles = getMgpArticles();
  const fileSlugs = new Set(articles.map((a) => a.slug));
  const dbPosts = (await getBlogPosts().catch(() => [])).filter((p) => p.category === MGP_BLOG_CATEGORY && !fileSlugs.has(p.slug));
  const urls: { loc: string; lastmod?: string; freq: string; pri: string }[] = [
    { loc: `${MGP_ORIGIN}/`, freq: "daily", pri: "1.0" },
    { loc: `${MGP_ORIGIN}/browse`, freq: "daily", pri: "0.9" },
    { loc: `${MGP_ORIGIN}/tryouts`, freq: "daily", pri: "0.7" },
    { loc: `${MGP_ORIGIN}/quick-posts`, freq: "daily", pri: "0.6" },
    { loc: `${MGP_ORIGIN}/blog`, lastmod: articles[0]?.date, freq: "weekly", pri: "0.7" },
    ...articles.map((a) => ({ loc: `${MGP_ORIGIN}/blog/${a.slug}`, lastmod: a.date, freq: "monthly", pri: "0.6" })),
    ...dbPosts.map((p) => ({ loc: `${MGP_ORIGIN}/blog/${p.slug}`, freq: "monthly", pri: "0.5" })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `<url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}<changefreq>${u.freq}</changefreq><priority>${u.pri}</priority></url>`)
    .join("\n")}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
