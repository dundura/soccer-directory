import { getBlogPostBySlug, getBlogPostSlugs, getBlogPosts } from "@/lib/db";
import { notFound, permanentRedirect } from "next/navigation";
import { MGP_BLOG_CATEGORY } from "@/lib/mgp-blog";
import type { Metadata } from "next";
import { BlogArticle } from "@/components/blog/blog-article";
import { prepareArticleHtml } from "@/lib/blog/article-html";
import { buildRecommendations } from "@/lib/blog/recommendations";
import { isGearPost, isoDate, snmAction } from "@/lib/blog/site-meta";
import { getMgpArticles } from "@/lib/mgp-blog-posts";
import { MGP_ORIGIN, mgpMetadata } from "@/lib/mgp-metadata";
import { SNM_HEADERS, headerBanner, isGenericCover } from "@/data/blog-headers";

export const revalidate = 3600;

const SITE = "https://myguestplayers.com";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    const slugs = await getBlogPostSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) return {};
  // MyGuestPlayers posts live on myguestplayers.com (the page 308s there): MGP title, canonical and og:url.
  if (post.category === MGP_BLOG_CATEGORY) return mgpMetadata({ host: "mgp", path: `/blog/${slug}`, title: post.title, description: post.excerpt || "", image: "home" });
  const { ogMeta } = await import("@/lib/og");
  const meta = ogMeta(
    `${post.title} | MyGuestPlayers Blog`,
    post.excerpt,
    post.coverImage,
    `/blog/${slug}`,
  );
  // Posts with only a stock cover share their header photo instead (Neil 2026-12-21).
  const banner = headerBanner(SNM_HEADERS, slug, SITE);
  if (!banner || !isGenericCover(post.coverImage)) return meta;
  const image = { url: banner.ldSrc, width: 1600, height: 900, alt: banner.alt };
  return { ...meta, openGraph: { ...meta.openGraph, images: [image] }, twitter: { ...meta.twitter, images: [image] } };
}

// Every Soccer Near Me post renders through the shared magazine template (Neil 2026-12-21).
export default async function BlogDetailPage({ params }: Props) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) notFound();
  // Guest Play articles live on myguestplayers.com/blog (Neil 2026-12-17).
  if (post.category === MGP_BLOG_CATEGORY) permanentRedirect(`https://myguestplayers.com/blog/${slug}`);
  const blogPosts = (await getBlogPosts()).filter((p) => p.category !== MGP_BLOG_CATEGORY);

  const hero = post.coverImage?.startsWith("http") ? post.coverImage : null;
  const prepared = prepareArticleHtml(post.content || `<p>${post.excerpt ?? ""}</p>`, { title: post.title, heroImage: hero, fallbackLead: post.excerpt });
  const canonical = `${SITE}/blog/${slug}`;
  const audience = /coach/i.test(post.category) ? "coaches" : "parents";
  const recs = buildRecommendations({
    title: post.title,
    category: post.category,
    extra: `${post.excerpt ?? ""} ${prepared.toc.map((t) => t.label).join(" ")}`,
    currentSlug: slug,
    audience,
    primary: blogPosts.map((p) => ({ slug: p.slug, title: p.title, excerpt: p.excerpt, category: p.category, image: p.coverImage?.startsWith("http") ? p.coverImage : null, href: `/blog/${p.slug}` })),
    backup: getMgpArticles().map((a) => ({ slug: a.slug, title: a.title, excerpt: a.excerpt, category: a.category, image: `${MGP_ORIGIN}${a.image}`, href: `${MGP_ORIGIN}/blog/${a.slug}`, external: true })),
  });
  const author = prepared.jsonLdAuthor
    ? { name: prepared.jsonLdAuthor, type: "Person" as const }
    : { name: "MyGuestPlayers", type: "Organization" as const, url: SITE };

  return (
    <BlogArticle
      site="snm"
      title={post.title}
      category={post.category}
      author={author}
      datePublished={isoDate(post.date)}
      readTime={post.readTime}
      hero={hero ? { src: hero, alt: post.title } : null}
      banner={headerBanner(SNM_HEADERS, slug, SITE)}
      prepared={prepared}
      description={post.excerpt}
      canonical={canonical}
      blogHref="/blog"
      breadcrumbs={[
        { name: "MyGuestPlayers", url: SITE },
        { name: "Blog", url: `${SITE}/blog` },
        { name: post.title, url: canonical },
      ]}
      publisher={{ name: "MyGuestPlayers", url: SITE, logo: `${SITE}/myguestplayers-assets/icons/android-chrome-512x512.png` }}
      recs={recs}
      action={snmAction(post.title, post.category)}
      gear={isGearPost(slug, post.category)}
      topicText={`${post.title} ${post.category} ${prepared.toc.map((t) => t.label).join(" ")}`}
    />
  );
}
