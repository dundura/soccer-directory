// The guest-play home page, shared by soccer-near-me.com/guest-play (now redirected) and myguestplayers.com/.
// Redesign (Neil 2026-12-19): photo hero with a team/player, state and age search that opens /browse,
// then upcoming opportunities, featured players and three blog posts. Real listings only.
import { getFilledThisMonth } from "@/lib/mgp-engagement";
import { getBlogPosts, getGuestOpportunities, getGuestPosts, getPlayerProfiles } from "@/lib/db";
import { MGP_BLOG_CATEGORY } from "@/lib/mgp-blog";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { MgpIcon } from "@/components/mgp/mgp-icon";
import { MgpCards, MgpGuideCard, MgpSectionTop } from "@/components/mgp/mgp-cards";
import { JsonLd } from "@/components/mgp/json-ld";
import { buildBoardItems, homePicks } from "@/lib/board-items";
import { mgpHomeJsonLd } from "@/lib/mgp-home-faq";
import { getMgpArticle, getMgpArticles } from "@/lib/mgp-blog-posts";
import { AGE_GROUPS } from "@/lib/guest-community";
import { ClubSearchForm } from "@/components/mgp/club-search";

/** Three blog posts under the listings: the training apps post always first, then the two newest posts (Neil 2026-12-24). */
const PINNED_POST = "best-soccer-training-apps-2027";
type HomePost = { slug: string; title: string; excerpt?: string; category?: string; image?: string; imageAlt?: string; w?: number; h?: number; readTime?: string; when: number };

function Choice({ label, name, icon, options, empty }: { label: string; name: string; icon: string; options: [string, string][]; empty?: string }) {
  return (
    <label className="mg-choice">
      <MgpIcon name={icon} size={22} />
      <span>
        <span className="mg-fieldname">{label}</span>
        <select name={name} aria-label={label} defaultValue="">
          {empty && <option value="">{empty}</option>}
          {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
      </span>
      <MgpIcon name="chevron-down" size={16} />
    </label>
  );
}

export async function GuestPlayHome({ mgp = false }: { mgp?: boolean }) {
  const [all, allPosts, filledThisMonth, players, dbBlog] = await Promise.all([
    getGuestOpportunities(),
    getGuestPosts().catch(() => []),
    getFilledThisMonth(),
    getPlayerProfiles().catch(() => []),
    mgp ? getBlogPosts().catch(() => []) : Promise.resolve([]),
  ]);
  const items = await buildBoardItems(all, allPosts, players);
  const picks = homePicks(items);
  const teams = picks.filter((i) => i.kind === "team");
  // International trips get their own home section below guest play (Neil 2026-12-19): featured first, then newest.
  const trips = [...items.filter((i) => i.trip && !i.past)]
    .sort((x, y) => Number(!!y.featured) - Number(!!x.featured) || (y.createdAt || "").localeCompare(x.createdAt || ""))
    .slice(0, 3).map((i) => ({ ...i, blurb: undefined }));
  const playersPicked = picks.filter((i) => i.kind === "player");
  // Search choices come from the listings themselves, so every choice matches how Browse filters.
  const states = [...new Set(items.map((i) => i.region).filter(Boolean))].sort();
  const present = new Set(items.flatMap((i) => (i.ageGroups?.length ? i.ageGroups : [i.ageGroup])).filter(Boolean));
  const ages = AGE_GROUPS.filter((a) => present.has(a));
  const files = getMgpArticles();
  const fileSlugs = new Set(files.map((a) => a.slug));
  const newest: HomePost[] = [
    ...files.map((a) => ({ slug: a.slug, title: a.title, excerpt: a.excerpt, category: a.category, image: a.image, imageAlt: a.imageAlt, w: a.imageWidth, h: a.imageHeight, readTime: a.readTime, when: Date.parse(a.date) || 0 })),
    ...dbBlog.filter((p) => p.category === MGP_BLOG_CATEGORY && !fileSlugs.has(p.slug))
      .map((p, i) => ({ slug: p.slug, title: p.title, excerpt: p.excerpt, image: p.coverImage, imageAlt: "", readTime: p.readTime, when: Date.parse(p.date) || Date.now() - i })),
  ].filter((p) => p.slug !== PINNED_POST).sort((a, b) => b.when - a.when);
  const pinned = getMgpArticle(PINNED_POST);
  const posts: HomePost[] = [
    ...(pinned ? [{ slug: pinned.slug, title: pinned.title, excerpt: pinned.excerpt, category: pinned.category, image: pinned.image, imageAlt: pinned.imageAlt, w: pinned.imageWidth, h: pinned.imageHeight, readTime: pinned.readTime, when: 0 }] : []),
    ...newest,
  ].slice(0, 3);

  return (
    <MgpPage bare>
      {mgp && <JsonLd data={mgpHomeJsonLd()} />}
      <section className="mg-hero">
        <div className="mg-hero-visual">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/myguestplayers-assets/v2/hero.webp" fetchPriority="high" alt="" />
        </div>
        <div className="mg-wrap mg-hero-inner">
          <h1>Find guest play opportunities.<br />Find a guest player.</h1>
          <p>Guest player spots for youth tournaments, showcases and trips.</p>
          <form action="/browse" method="get" className="mg-hsearch" aria-label="Find guest play">
            <Choice label="Looking for" name="tab" icon="users" options={[["teams", "Opportunities"], ["players", "A player"]]} />
            <Choice label="Location" name="state" icon="map-pin" options={states.map((s) => [s, s])} empty="All states" />
            <Choice label="Age group" name="age" icon="shirt" options={ages.map((a) => [a, /^\d{4}$/.test(a) ? `Born ${a}` : a])} empty="All ages" />
            <button className="mg-btn mg-primary" type="submit"><MgpIcon name="search" size={21} />Search</button>
          </form>
          {filledThisMonth > 0 && (
            <p className="mg-hero-note">{filledThisMonth === 1 ? "1 guest spot filled this month" : `${filledThisMonth} guest spots filled this month`}</p>
          )}
        </div>
      </section>
      <div className="mg-wrap mg-home">
        {mgp && (
          <section className="cs-home" aria-labelledby="home-clubs">
            <div className="cs-home-box">
              <h2 id="home-clubs">Find a club</h2>
              <ClubSearchForm variant="compact" />
            </div>
          </section>
        )}
        <section aria-labelledby="home-teams">
          <MgpSectionTop id="home-teams" title="Upcoming opportunities" href="/browse?tab=teams" />
          {teams.length ? <MgpCards items={teams} /> : <p className="mg-subline">No openings yet. <a href="/guest-play/posts/new" className="font-bold underline">Post a listing</a></p>}
        </section>
        <section aria-labelledby="home-players">
          <MgpSectionTop id="home-players" title="Featured players" href="/browse?tab=players" />
          {playersPicked.length ? <MgpCards items={playersPicked} /> : <p className="mg-subline">No player listings yet.</p>}
        </section>
        {trips.length > 0 && (
          <section aria-labelledby="home-trips">
            <MgpSectionTop id="home-trips" title="International trips" href="/browse?tab=trips" />
            <MgpCards items={trips} />
          </section>
        )}
        {mgp && posts.length > 0 && (
          <section aria-labelledby="home-blog">
            <MgpSectionTop id="home-blog" title="From the blog" href="/blog" cta="See all" />
            <ul className="mg-cards">
              {posts.map((c) => (
                <MgpGuideCard key={c.slug} g={{ slug: c.slug, title: c.title, excerpt: c.excerpt, category: c.category, image: c.image, imageAlt: c.imageAlt, w: c.w, h: c.h, footer: c.readTime ? `${c.readTime} read` : undefined }} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </MgpPage>
  );
}
