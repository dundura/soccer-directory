// myguestplayers.com/blog: guest play articles (Neil 2026-12-17). Posts live in the same blog
// table as Soccer Near Me; the "Guest Play" category belongs to MyGuestPlayers.
import type { Metadata } from "next";
import { getBlogPosts } from "@/lib/db";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { MGP_BLOG_CATEGORY } from "@/lib/mgp-blog";

export const revalidate = 600;
export const metadata: Metadata = {
  title: { absolute: "Blog | MyGuestPlayers" },
  description: "Guest playing tips for soccer families and teams: tournaments, showcases, exposure and finding the right spots.",
  alternates: { canonical: "https://myguestplayers.com/blog" },
};

export default async function MgpBlogPage() {
  const posts = (await getBlogPosts().catch(() => [])).filter((p) => p.category === MGP_BLOG_CATEGORY);
  return (
    <MgpPage>
      <h1 className="text-3xl sm:text-[42px] font-extrabold tracking-tight text-primary">Blog</h1>
      <p className="mt-1 text-lg text-primary">Guest playing tips for soccer families and teams.</p>
      <div aria-hidden="true" className="mt-3 h-1 w-[60px] rounded bg-accent" />
      {posts.length === 0 ? (
        <p className="mt-8 text-muted">New articles are on the way.</p>
      ) : (
        <ul className="mt-6 divide-y divide-gray-200">
          {posts.map((p) => (
            <li key={p.id}>
              <a href={`/blog/${p.slug}`} className="group flex gap-5 py-5">
                {p.coverImage && <img src={p.coverImage} alt="" loading="lazy" className="hidden sm:block h-28 w-40 shrink-0 rounded-xl object-cover" />}
                <span className="min-w-0">
                  <span className="block text-xl sm:text-[23px] font-bold leading-snug text-primary group-hover:text-accent">{p.title}</span>
                  <span className="mt-1 block text-[15px] text-muted">{[p.date, p.readTime && `${p.readTime} read`].filter(Boolean).join(" · ")}</span>
                  {p.excerpt && <span className="mt-1.5 block text-[16px] text-gray-600 line-clamp-2">{p.excerpt}</span>}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </MgpPage>
  );
}
