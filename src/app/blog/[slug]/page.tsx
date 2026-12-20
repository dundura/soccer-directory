import { getBlogPostBySlug, getBlogPostSlugs, getBlogPosts } from "@/lib/db";
import { Badge } from "@/components/ui";
import { InternalLinkBlock } from "@/components/internal-link-block";
import { notFound, permanentRedirect } from "next/navigation";
import { MGP_BLOG_CATEGORY } from "@/lib/mgp-blog";
import type { Metadata } from "next";
import { SkillMovesBox } from "@/components/skill-moves-box";
import { splitMiddle } from "@/lib/split-middle";

export const revalidate = 3600;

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
  const { ogMeta } = await import("@/lib/og");
  return ogMeta(
    `${post.title} | Soccer Near Me Blog`,
    post.excerpt,
    post.coverImage,
    `/blog/${slug}`,
  );
}

export default async function BlogDetailPage({ params }: Props) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) notFound();
  // Guest Play articles live on myguestplayers.com/blog (Neil 2026-12-17).
  if (post.category === MGP_BLOG_CATEGORY) permanentRedirect(`https://myguestplayers.com/blog/${slug}`);
  const blogPosts = (await getBlogPosts()).filter((p) => p.category !== MGP_BLOG_CATEGORY);

  return (
    <>
      <div className="bg-primary text-white py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <a href="/blog" className="text-white/50 text-sm hover:text-white transition-colors mb-4 inline-block">← All Articles</a>
          <Badge variant="orange">{post.category}</Badge>
          <h1 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-bold mt-4 mb-3">{post.title}</h1>
          <div className="flex items-center gap-3 text-white/50 text-sm">
            <span>{post.date}</span>
            <span>·</span>
            <span>{post.readTime} read</span>
          </div>
        </div>
      </div>

      <div className="bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {/* Article Content */}
          <div className="max-w-none mb-12">
            {post.content ? (
              (() => { const h = splitMiddle(post.content); return h ? (<>
                <div className="blog-article-body" dangerouslySetInnerHTML={{ __html: h[0] }} />
                <div className="my-10"><SkillMovesBox site="snm" /></div>
                <div className="blog-article-body" dangerouslySetInnerHTML={{ __html: h[1] }} />
              </>) : <div className="blog-article-body" dangerouslySetInnerHTML={{ __html: post.content }} />; })()
            ) : (
              <div className="prose prose-lg max-w-none">
                <p className="text-muted text-lg leading-relaxed">{post.excerpt}</p>
              </div>
            )}
          </div>

          {/* Internal links to directory pages */}
          <InternalLinkBlock category={post.category} />

          {/* Skill Moves free account at the end of every article (Neil 2026-12-20) */}
          <SkillMovesBox site="snm" />

          {/* Related Posts */}
          <div className="mt-12 pt-12 border-t border-border">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold mb-6">Related Articles</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {blogPosts
                .filter((p) => p.id !== post.id)
                .slice(0, 2)
                .map((p) => (
                  <a
                    key={p.id}
                    href={`/blog/${p.slug}`}
                    className="group block bg-white rounded-2xl border border-border p-5 hover:shadow-lg transition-all"
                  >
                    <Badge variant="orange">{p.category}</Badge>
                    <h3 className="font-[family-name:var(--font-display)] font-bold mt-2 mb-1 group-hover:text-accent-hover transition-colors">
                      {p.title}
                    </h3>
                    <p className="text-muted text-sm line-clamp-2">{p.excerpt}</p>
                  </a>
                ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
