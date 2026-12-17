import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBlogPostBySlug, getBlogPosts } from "@/lib/db";
import { MgpPage, MgpButton } from "@/components/mgp/mgp-ui";
import { MGP_BLOG_CATEGORY } from "@/lib/mgp-blog";
import { mgpMetadata } from "@/lib/mgp-metadata";

export const revalidate = 600;
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug).catch(() => null);
  if (!post || post.category !== MGP_BLOG_CATEGORY) return {};
  const meta = mgpMetadata({ host: "mgp", path: `/blog/${slug}`, title: post.title, description: post.excerpt, image: "home" });
  return post.coverImage
    ? { ...meta, openGraph: { ...meta.openGraph, images: [{ url: post.coverImage, alt: post.title }] }, twitter: { ...meta.twitter, images: [{ url: post.coverImage, alt: post.title }] } }
    : meta;
}

export default async function MgpBlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug).catch(() => null);
  if (!post || post.category !== MGP_BLOG_CATEGORY) notFound();
  const more = (await getBlogPosts().catch(() => [])).filter((p) => p.category === MGP_BLOG_CATEGORY && p.id !== post.id).slice(0, 3);
  return (
    <MgpPage>
      <a href="/blog" className="text-[15px] font-bold text-accent hover:underline">‹ All articles</a>
      <h1 className="mt-3 text-3xl sm:text-[40px] font-extrabold leading-tight tracking-tight text-primary">{post.title}</h1>
      <p className="mt-2 text-[15px] text-muted">{[post.date, post.readTime && `${post.readTime} read`].filter(Boolean).join(" · ")}</p>
      {post.coverImage && <img src={post.coverImage} alt="" className="mt-6 w-full rounded-2xl object-cover" />}
      <div className="mt-8">
        {post.content
          ? <div className="blog-article-body" dangerouslySetInnerHTML={{ __html: post.content }} />
          : <p className="text-lg text-primary">{post.excerpt}</p>}
      </div>
      <div className="mt-10 rounded-2xl bg-[#EAF1F8] p-6 text-center">
        <p className="text-xl font-bold text-primary">Find a team. Find a guest player.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3"><MgpButton href="/guest-play/posts/new">Post a listing</MgpButton></div>
      </div>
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
