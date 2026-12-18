// The guest-play board page, shared by soccer-near-me.com/guest-play and myguestplayers.com/ (Neil, 2026-12-17).
// mgp: adds the intro + FAQ section and the structured data (myguestplayers.com only).
import { getFilledThisMonth } from "@/lib/mgp-engagement";
import { AlertSignup } from "@/components/mgp/alert-signup";
import { Suspense } from "react";
import { getGuestOpportunities, getGuestPosts, getPlayerProfiles } from "@/lib/db";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { JsonLd } from "@/components/mgp/json-ld";
import { buildBoardItems, homePicks } from "@/lib/board-items";
import { mgpHomeJsonLd } from "@/lib/mgp-home-faq";
import { getMgpArticle } from "@/lib/mgp-blog-posts";
import { BoardView, CommunityBoard } from "./board";

export async function GuestPlayHome({ mgp = false }: { mgp?: boolean }) {
  const [all, allPosts, filledThisMonth, players] = await Promise.all([
    getGuestOpportunities(),
    getGuestPosts().catch(() => []),
    getFilledThisMonth(),
    getPlayerProfiles().catch(() => []),
  ]);
  const items = homePicks(await buildBoardItems(all, allPosts, players));
  // On myguestplayers.com ?view= links 301 to /browse, so the buttons go there directly (Neil, 2026-12-17).
  const teamsHref = mgp ? "/browse?tab=teams" : "?view=teams#listings";
  const playersHref = mgp ? "/browse?tab=players" : "?view=players#listings";

  return (
    <MgpPage width="wide">
      {mgp && <JsonLd data={mgpHomeJsonLd()} />}
      <section className="text-center pt-2 pb-8 sm:pb-10">
        <h1 className="text-4xl sm:text-[56px] font-extrabold tracking-tight text-primary leading-tight">
          Find a team. Find a guest player.
        </h1>
        <p className="mt-3 text-lg sm:text-2xl text-primary">Guest player spots for youth tournaments, showcases and trips.</p>
        <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-7">
          <a href={teamsHref} className="sm:w-[324px] rounded-lg bg-accent px-6 py-4 text-xl font-bold text-white hover:bg-accent-hover transition-colors">Find a team</a>
          <a href={playersHref} className="sm:w-[324px] rounded-lg border-2 border-primary px-6 py-[14px] text-xl font-bold text-primary hover:bg-primary hover:text-white transition-colors">Find guest players</a>
        </div>
        {filledThisMonth > 0 && (
          <p className="mt-5 text-[17px] font-bold text-primary">
            {filledThisMonth === 1 ? "1 guest spot filled this month" : `${filledThisMonth} guest spots filled this month`}
          </p>
        )}
      </section>
      {/* Fallback = the same board, server-rendered, so the listings are in the page HTML (Neil, 2026-12-17). */}
      <Suspense fallback={<BoardView items={items} filters={false} />}>
        <CommunityBoard items={items} filters={false} />
      </Suspense>
      {mgp && <MgpHomeBlog />}
      {/* Alerts sit below the blog posts (Neil 2026-12-18). */}
      <div className="mt-12">
        <Suspense fallback={null}><AlertSignup /></Suspense>
      </div>
    </MgpPage>
  );
}

/** Three blog posts under the board on myguestplayers.com, replacing the intro + FAQ (Neil 2026-12-18). */
const HOME_POSTS = ["best-soccer-training-apps-2027", "what-is-a-guest-player-youth-soccer", "how-to-find-a-guest-player-spot"];
function MgpHomeBlog() {
  const posts = HOME_POSTS.map((slug) => getMgpArticle(slug)).filter((p): p is NonNullable<typeof p> => !!p);
  if (!posts.length) return null;
  return (
    <section aria-labelledby="home-blog" className="mt-14 border-t border-gray-200 pt-10">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="home-blog" className="text-[28px] sm:text-[32px] font-bold text-primary">From the blog</h2>
        <a href="/blog" className="shrink-0 text-[15px] font-bold text-accent hover:underline">See all →</a>
      </div>
      <div aria-hidden="true" className="mt-3 h-1 w-[60px] rounded bg-accent" />
      <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((c) => (
          <li key={c.slug} className="flex">
            <a href={`/blog/${c.slug}`} className="group flex w-full flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white transition-shadow hover:shadow-lg">
              {c.image && (
                <img src={c.image} alt={c.imageAlt || ""} width={c.imageWidth} height={c.imageHeight} loading="lazy" decoding="async"
                  sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" className="aspect-[16/9] w-full object-cover" />
              )}
              <span className="flex flex-1 flex-col p-5">
                {c.category && <span className="text-[13px] font-bold uppercase tracking-wide text-accent">{c.category}</span>}
                <span className="mt-1 block text-xl font-bold leading-snug text-primary group-hover:text-accent">{c.title}</span>
                {c.excerpt && <span className="mt-2 block text-[15px] leading-relaxed text-gray-600 line-clamp-3">{c.excerpt}</span>}
                <span className="mt-auto pt-3 block text-[14px] text-muted">{c.readTime} read</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
