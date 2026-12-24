import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBlogPostBySlug, getBlogPosts } from "@/lib/db";
import { MgpPage } from "@/components/mgp/mgp-ui";
import type { BlogPost } from "@/lib/types";
import { BlogArticle } from "@/components/blog/blog-article";
import { prepareArticleHtml } from "@/lib/blog/article-html";
import { buildRecommendations } from "@/lib/blog/recommendations";
import { isoDate, mgpAction, mgpAudience } from "@/lib/blog/site-meta";
import { MGP_BLOG_CATEGORY } from "@/lib/mgp-blog";
import { getMgpArticle, getMgpArticles, type MgpArticle } from "@/lib/mgp-blog-posts";
import { MGP_ORIGIN, mgpMetadata } from "@/lib/mgp-metadata";
import { MGP_HEADERS, headerBanner, isGenericCover } from "@/data/blog-headers";
import { mlsAcademyMode, mlsSocialImage } from "@/data/mls-academies";
import { ECNL, ecnlPillar } from "@/data/ecnl-clubs";

export const revalidate = 600;
const SNM = "https://www.soccer-near-me.com";
type Props = { params: Promise<{ slug: string }> };

// The launch articles are built at deploy time; DB "Guest Play" posts render on request.
export function generateStaticParams() {
  return getMgpArticles().map((a) => ({ slug: a.slug }));
}

function articleMetadata(a: MgpArticle): Metadata {
  const url = `${MGP_ORIGIN}/blog/${a.slug}`;
  const title = `${a.metaTitle} | MyGuestPlayers`;
  const image = { url: `${MGP_ORIGIN}${a.image}`, width: a.imageWidth, height: a.imageHeight, alt: a.imageAlt };
  return {
    title: { absolute: title },
    description: a.metaDescription,
    alternates: { canonical: url },
    authors: [{ name: a.author }],
    openGraph: { title, description: a.metaDescription, url, siteName: "MyGuestPlayers", type: "article", publishedTime: a.date, modifiedTime: a.date, authors: [a.author], section: a.category, images: [image] },
    twitter: { card: "summary_large_image", title, description: a.metaDescription, images: [{ url: image.url, alt: image.alt }] },
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = getMgpArticle(slug);
  if (article) return articleMetadata(article);
  const post = await getBlogPostBySlug(slug).catch(() => null);
  if (!post || post.category !== MGP_BLOG_CATEGORY) return {};
  const meta = mgpMetadata({ host: "mgp", path: `/blog/${slug}`, title: post.title, description: post.excerpt, image: "home" });
  // A stock cover gives way to the header photo (Neil 2026-12-21).
  const banner = headerBanner(MGP_HEADERS, slug, MGP_ORIGIN);
  const ecnlSide = ecnlPillar(slug);
  const social = mlsSocialImage(slug) ?? (ecnlSide ? { url: ECNL[ecnlSide].social, width: 1200, height: 630 } : null);
  const image = social
    ? { ...social, alt: post.title }
    : banner && isGenericCover(post.coverImage)
    ? { url: banner.ldSrc, width: 1600, height: 900, alt: banner.alt }
    : post.coverImage ? { url: post.coverImage, alt: post.title } : null;
  return image ? { ...meta, openGraph: { ...meta.openGraph, images: [image] }, twitter: { ...meta.twitter, images: [image] } } : meta;
}

function mgpRecs(title: string, category: string, extra: string, currentSlug: string, audience: "coaches" | "parents", dbPosts: BlogPost[], snmPosts: BlogPost[]) {
  return buildRecommendations({
    title, category, extra, currentSlug, audience,
    primary: [
      ...getMgpArticles().map((a) => ({ slug: a.slug, title: a.title, excerpt: a.excerpt, category: a.category, image: a.image, href: `/blog/${a.slug}` })),
      ...dbPosts.map((p) => ({ slug: p.slug, title: p.title, excerpt: p.excerpt, category: p.category, image: p.coverImage?.startsWith("http") ? p.coverImage : null, href: `/blog/${p.slug}` })),
    ],
    backup: snmPosts.map((p) => ({ slug: p.slug, title: p.title, excerpt: p.excerpt, category: p.category, image: p.coverImage?.startsWith("http") ? p.coverImage : null, href: `${SNM}/blog/${p.slug}`, external: true })),
  });
}

const PUBLISHER = { name: "MyGuestPlayers", url: MGP_ORIGIN, logo: `${MGP_ORIGIN}/myguestplayers-assets/icons/android-chrome-512x512.png` };

// Every MyGuestPlayers post (Markdown launch articles and DB "Guest Play" posts) renders through the
// shared magazine template (Neil 2026-12-21), inside the MyGuestPlayers header and footer.
export default async function MgpBlogPostPage({ params }: Props) {
  const { slug } = await params;
  const all = await getBlogPosts().catch(() => [] as BlogPost[]);
  const dbMgp = all.filter((p) => p.category === MGP_BLOG_CATEGORY);
  const snmPosts = all.filter((p) => p.category !== MGP_BLOG_CATEGORY);
  const url = `${MGP_ORIGIN}/blog/${slug}`;
  const crumbs = (title: string) => [
    { name: "MyGuestPlayers", url: MGP_ORIGIN },
    { name: "Blog", url: `${MGP_ORIGIN}/blog` },
    { name: title, url },
  ];

  const a = getMgpArticle(slug);
  if (a) {
    const prepared = prepareArticleHtml(a.html, { title: a.title, heroImage: a.image, fallbackLead: a.excerpt });
    const audience = mgpAudience(a.title, a.category);
    const toc = prepared.toc.map((t) => t.label).join(" ");
    return (
      <MgpPage bare>
        <BlogArticle
          site="mgp"
          title={a.title}
          category={a.category}
          author={{ name: a.author, type: "Person" }}
          datePublished={a.date}
          readTime={a.readTime}
          hero={{ src: a.image, ldSrc: `${MGP_ORIGIN}${a.image}`, alt: a.imageAlt, width: a.imageWidth, height: a.imageHeight }}
          banner={headerBanner(MGP_HEADERS, a.slug, MGP_ORIGIN)}
          prepared={prepared}
          description={a.metaDescription}
          canonical={url}
          blogHref="/blog"
          breadcrumbs={crumbs(a.title)}
          publisher={PUBLISHER}
          recs={mgpRecs(a.title, a.category, `${a.excerpt} ${toc}`, a.slug, audience, dbMgp, snmPosts)}
          action={mgpAction(audience)}
          gear={false}
          topicText={`${a.title} ${a.category} ${toc}`}
        />
      </MgpPage>
    );
  }

  const post = await getBlogPostBySlug(slug).catch(() => null);
  if (!post || post.category !== MGP_BLOG_CATEGORY) notFound();
  const hero = post.coverImage?.startsWith("http") ? post.coverImage : null;
  const academy = mlsAcademyMode(slug);
  const ecnl = ecnlPillar(slug);
  // The pillar's stadium hero replaces the content's own top image (no double hero).
  const content = academy === "pillar" || ecnl ? (post.content || "").replace(/^\s*<p>\s*<img\b[^>]*>\s*<\/p>/i, "") : post.content;
  const prepared = prepareArticleHtml(content || `<p>${post.excerpt ?? ""}</p>`, { title: post.title, heroImage: hero, fallbackLead: post.excerpt });
  const audience = mgpAudience(post.title, "");
  const toc = prepared.toc.map((t) => t.label).join(" ");
  return (
    <MgpPage bare>
      <BlogArticle
        site="mgp"
        title={post.title}
        category="Guest Play"
        author={prepared.jsonLdAuthor ? { name: prepared.jsonLdAuthor, type: "Person" } : { name: "MyGuestPlayers", type: "Organization", url: MGP_ORIGIN }}
        datePublished={isoDate(post.date)}
        readTime={post.readTime}
        hero={hero ? { src: hero, alt: post.title } : null}
        banner={headerBanner(MGP_HEADERS, slug, MGP_ORIGIN)}
        prepared={prepared}
        description={post.excerpt}
        canonical={url}
        blogHref="/blog"
        breadcrumbs={crumbs(post.title)}
        publisher={PUBLISHER}
        recs={mgpRecs(post.title, "Guest Play", `${post.excerpt ?? ""} ${toc}`, slug, audience, dbMgp, snmPosts)}
        action={mgpAction(audience)}
        gear={false}
        topicText={`${post.title} guest play ${toc}`}
        academy={academy ? { mode: academy, slug } : null}
        ecnl={ecnl}
      />
    </MgpPage>
  );
}
