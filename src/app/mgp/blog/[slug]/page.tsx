import type { Metadata } from "next";
import { SkillMovesBox } from "@/components/skill-moves-box";
import { splitMiddle } from "@/lib/split-middle";
import { notFound } from "next/navigation";
import { getBlogPostBySlug, getBlogPosts } from "@/lib/db";
import { MgpPage, MgpButton } from "@/components/mgp/mgp-ui";
import { MgpGuideCard, MgpSectionTop } from "@/components/mgp/mgp-cards";
import { MGP_BLOG_CATEGORY } from "@/lib/mgp-blog";
import { getMgpArticle, getMgpArticles, articleDate, type MgpArticle } from "@/lib/mgp-blog-posts";
import { MGP_ORIGIN, mgpMetadata } from "@/lib/mgp-metadata";

export const revalidate = 600;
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
  return post.coverImage
    ? { ...meta, openGraph: { ...meta.openGraph, images: [{ url: post.coverImage, alt: post.title }] }, twitter: { ...meta.twitter, images: [{ url: post.coverImage, alt: post.title }] } }
    : meta;
}

function BottomCta({ coach }: { coach?: boolean }) {
  return (
    <div className="mt-10 rounded-2xl bg-[#e7eff8] p-6 text-center">
      <p className="text-xl font-bold text-primary">Find a team. Find a guest player.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        {coach ? (
          <>
            <MgpButton href="/guest-play/posts/new?kind=team">Post a listing</MgpButton>
            <a href="/browse?tab=players" className="inline-flex w-full sm:w-auto items-center justify-center rounded-lg border-2 border-primary px-6 py-3 text-base sm:text-[17px] font-bold text-primary hover:bg-white">Browse players</a>
          </>
        ) : (
          <>
            <MgpButton href="/browse?tab=teams">Find guest spots</MgpButton>
            <a href="/guest-play/posts/new" className="inline-flex w-full sm:w-auto items-center justify-center rounded-lg border-2 border-primary px-6 py-3 text-base sm:text-[17px] font-bold text-primary hover:bg-white">Post a listing</a>
          </>
        )}
      </div>
    </div>
  );
}

function ArticleView({ a }: { a: MgpArticle }) {
  const url = `${MGP_ORIGIN}/blog/${a.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: a.title,
    description: a.metaDescription,
    image: { "@type": "ImageObject", url: `${MGP_ORIGIN}${a.image}`, width: a.imageWidth, height: a.imageHeight },
    datePublished: a.date,
    dateModified: a.date,
    author: { "@type": "Person", name: a.author },
    publisher: { "@type": "Organization", name: "MyGuestPlayers", url: MGP_ORIGIN, logo: { "@type": "ImageObject", url: `${MGP_ORIGIN}/myguestplayers-assets/icons/android-chrome-512x512.png` } },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    articleSection: a.category,
    inLanguage: "en-US",
  };
  const more = getMgpArticles().filter((x) => x.slug !== a.slug).slice(0, 3);
  return (
    <MgpPage>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <a href="/blog" className="inline-flex items-center gap-2 text-[15px] font-bold text-primary hover:text-accent mb-5">‹ All articles</a>
      <article className="mg-panel mg-dcard">
        <p className="mg-topic">{a.category}</p>
        <h1 className="mt-1 text-3xl sm:text-[40px] font-extrabold leading-tight tracking-tight text-primary">{a.title}</h1>
        <p className="mt-2 text-[15px] text-muted">
          By <span className="font-semibold text-primary">{a.author}</span> · <time dateTime={a.date}>{articleDate(a.date)}</time> · {a.readTime} read
        </p>
        <img src={a.image} alt={a.imageAlt} width={a.imageWidth} height={a.imageHeight} fetchPriority="high" decoding="async"
          sizes="(min-width: 1000px) 952px, 100vw" className="mt-6 h-auto w-full rounded-2xl" /* whole image, no crop (Neil, 2026-12-17) */ />
        {(() => { const h = splitMiddle(a.html); return h ? (<>
          <div className="mgp-article blog-article-body mt-8" dangerouslySetInnerHTML={{ __html: h[0] }} />
          <div className="my-10"><SkillMovesBox site="mgp" /></div>
          <div className="mgp-article blog-article-body" dangerouslySetInnerHTML={{ __html: h[1] }} />
        </>) : <div className="mgp-article blog-article-body mt-8" dangerouslySetInnerHTML={{ __html: a.html }} />; })()}
      </article>
      {/* Skill Moves free account at the end of every article (Neil 2026-12-20) */}
      <SkillMovesBox site="mgp" />
      <BottomCta coach={a.category === "Coaching"} />
      {more.length > 0 && (
        <nav aria-label="More articles" className="mt-12">
          <MgpSectionTop title="More articles" href="/blog" cta="See all" />
          <ul className="mg-cards">
            {more.map((m) => (
              <MgpGuideCard key={m.slug} g={{ slug: m.slug, title: m.title, category: m.category, image: m.image, imageAlt: m.imageAlt, w: m.imageWidth, h: m.imageHeight, footer: m.readTime ? `${m.readTime} read` : undefined }} />
            ))}
          </ul>
        </nav>
      )}
    </MgpPage>
  );
}

export default async function MgpBlogPostPage({ params }: Props) {
  const { slug } = await params;
  const article = getMgpArticle(slug);
  if (article) return <ArticleView a={article} />;
  const post = await getBlogPostBySlug(slug).catch(() => null);
  if (!post || post.category !== MGP_BLOG_CATEGORY) notFound();
  const more = (await getBlogPosts().catch(() => [])).filter((p) => p.category === MGP_BLOG_CATEGORY && p.id !== post.id).slice(0, 3);
  return (
    <MgpPage>
      <a href="/blog" className="inline-flex items-center gap-2 text-[15px] font-bold text-primary hover:text-accent mb-5">‹ All articles</a>
      <div className="mg-panel mg-dcard">
      <h1 className="mt-3 text-3xl sm:text-[40px] font-extrabold leading-tight tracking-tight text-primary">{post.title}</h1>
      <p className="mt-2 text-[15px] text-muted">{[post.date, post.readTime && `${post.readTime} read`].filter(Boolean).join(" · ")}</p>
      {post.coverImage && <img src={post.coverImage} alt="" className="mt-6 w-full rounded-2xl object-cover" />}
      <div className="mt-8">
        {post.content
          ? (() => { const h = splitMiddle(post.content); return h ? (<>
            <div className="blog-article-body" dangerouslySetInnerHTML={{ __html: h[0] }} />
            <div className="my-10"><SkillMovesBox site="mgp" /></div>
            <div className="blog-article-body" dangerouslySetInnerHTML={{ __html: h[1] }} />
          </>) : <div className="blog-article-body" dangerouslySetInnerHTML={{ __html: post.content }} />; })()
          : <p className="text-lg text-primary">{post.excerpt}</p>}
      </div>
      </div>
      <SkillMovesBox site="mgp" />
      <BottomCta />
      {more.length > 0 && (
        <div className="mt-10 border-t border-gray-200 pt-8">
          <h2 className="text-2xl font-bold text-primary">More articles</h2>
          <ul className="mt-3 divide-y divide-gray-200">
            {more.map((p) => <li key={p.id}><a href={`/blog/${p.slug}`} className="block py-3 text-lg font-bold text-primary hover:text-accent">{p.title}</a></li>)}
          </ul>
        </div>
      )}
    </MgpPage>
  );
}
