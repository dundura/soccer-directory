import type { Metadata } from "next";
import {
  getClubs, getTeams, getTrainers, getCamps, getTournaments, getFutsalTeams,
  getPlayerProfiles, getTryouts, getSpecialEvents, getPodcasts, getYoutubeChannels,
  getFacebookGroups, getInstagramPages, getTikTokPages, getServices, getTrainingApps,
  getBlogs, getSoccerBooks, getPhotoVideoServices, getScrimmages, getMemberArticles,
} from "@/lib/db";
import { getNewsArticles, getLatestPodcastEpisode, type NewsArticle } from "@/lib/news";
import { AnytimeInlineCTA } from "@/components/ui";
// Popups off (Neil 2026-12-19): new ones coming. Component kept in src/components/site-popup.tsx.
// import SitePopup from "@/components/site-popup";
import { SnHeroSearch } from "@/components/snm/hero-search";
import { Icon } from "@/components/snm/icon";
import { GridCard, SectionRow, ListCTA, plainText, placeOf, realImage, type CardListing } from "@/components/snm/cards";

export const revalidate = 3600;

const HOME_TITLE = "Youth Soccer Clubs, Teams, Camps & Trainers | Soccer Near Me";
const HOME_DESC = "The #1 directory for youth soccer. Find clubs, teams, private trainers, camps, and guest player opportunities near you. Powered by Anytime Soccer Training.";
const HOME_IMAGE = "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/uploads/1774543421478-69mfuk.png";

export const metadata: Metadata = {
  title: HOME_TITLE,
  description: HOME_DESC,
  alternates: { canonical: "https://www.soccer-near-me.com/" },
  openGraph: {
    title: HOME_TITLE,
    description: HOME_DESC,
    url: "https://www.soccer-near-me.com/",
    siteName: "Soccer Near Me",
    images: [{ url: HOME_IMAGE, width: 1200, height: 630, type: "image/png" }],
    type: "website",
  },
  twitter: { card: "summary_large_image", title: HOME_TITLE, description: HOME_DESC, images: [HOME_IMAGE] },
};

/* ── Helpers ──────────────────────────────────────────────── */

type Rec = Record<string, any>;

/** Normalize any listing record into the redesign card shape (real data only, no invented fields). */
function toCard(item: Rec, path: string, kind: string, facts: (string | null | undefined)[], icon: string, name?: string): CardListing {
  return {
    href: `/${path}/${item.slug}`,
    name: name || item.name || "",
    kind,
    place: placeOf(item.city, item.state),
    facts: facts.filter(Boolean).map(String).slice(0, 3),
    snippet: plainText(item.description, 24),
    image: item.teamPhoto || item.imageUrl || item.image_url,
    logo: item.logo,
    featured: !!item.featured,
    icon,
  };
}

/** Featured first (shuffled), then the rest shuffled: same ordering rule as the old homepage. */
function sortFeaturedFirst<T extends { featured?: boolean }>(items: T[]): T[] {
  const featured = items.filter((i) => i.featured).sort(() => Math.random() - 0.5);
  const rest = items.filter((i) => !i.featured).sort(() => Math.random() - 0.5);
  return [...featured, ...rest];
}

/** Feed titles sometimes arrive with HTML entities (e.g. "What We&#8217;re Reading"). */
function decode(text?: string) {
  return (text || "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
}

function fmtDate(d: Date) {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const SHORTCUTS: [string, string, string][] = [
  ["Clubs", "/clubs", "shield"], ["Teams", "/teams", "shirt"], ["Tryouts", "/tryouts", "calendar-check"],
  ["Camps", "/camps", "tent-tree"], ["Trainers", "/trainers", "users"], ["Tournaments", "/tournaments", "trophy"],
  ["Search all", "/search", "layout-grid"],
];

/** Every directory, so the homepage keeps linking to all category pages. */
const ALL_CATEGORIES: [string, string, string][] = [
  ["Clubs", "/clubs", "shield"], ["Teams", "/teams", "shirt"], ["Tryouts", "/tryouts", "calendar-check"],
  ["Guest play", "/guest-play", "user-round-plus"], ["Futsal", "/futsal", "target"], ["Scrimmages", "/scrimmages", "flag"],
  ["Camps", "/camps", "tent-tree"], ["Tournaments", "/tournaments", "trophy"], ["Special events", "/special-events", "calendar"],
  ["Soccer trips", "/international-trips", "plane"], ["Trainers", "/trainers", "users"], ["Consultants", "/consultants", "chart-column-big"],
  ["College recruiting", "/college-recruiting", "graduation-cap"], ["Photo & video", "/photo-video-services", "camera"],
  ["Other services", "/services", "briefcase-business"], ["Podcasts", "/podcasts", "mic"], ["YouTube channels", "/youtube-channels", "square-play"],
  ["Soccer blogs", "/blogs", "book-open"], ["Training apps", "/training-apps", "smartphone"], ["Books & authors", "/books-and-authors", "book-open"],
];

/* ── Page ──────────────────────────────────────────────────── */

export default async function HomePage() {
  const [
    clubs, teams, trainers, camps, tournaments, futsalTeams,
    players, tryouts, specialEvents, podcasts, youtubeChannels,
    facebookGroups, instagramPages, tiktokPages, services, trainingApps,
    blogs, soccerBooks, photoVideoServices, scrimmages,
  ] = await Promise.all([
    getClubs(), getTeams(), getTrainers(), getCamps(), getTournaments(), getFutsalTeams(),
    getPlayerProfiles(), getTryouts(), getSpecialEvents(), getPodcasts(), getYoutubeChannels(),
    getFacebookGroups(), getInstagramPages(), getTikTokPages(), getServices(), getTrainingApps(),
    getBlogs(), getSoccerBooks(), getPhotoVideoServices(), getScrimmages(),
  ]);

  const [{ carousel: newsCarousel, links: newsLinks }, latestEpisode, communityPosts] = await Promise.all([
    getNewsArticles(),
    getLatestPodcastEpisode(),
    getMemberArticles(),
  ]);

  /* Featured listings: pooled from every category, shuffled (as before). Paths fixed to the real routes. */
  const featuredPool: CardListing[] = [
    ...clubs.filter((c) => c.featured).map((c) => toCard(c, "clubs", "Club", [c.level, c.gender], "shield")),
    ...teams.filter((t) => t.featured).map((t) => toCard(t, "teams", "Team", [t.ageGroup, t.level, t.gender], "shirt")),
    ...trainers.filter((t) => t.featured).map((t) => toCard(t, "trainers", "Trainer", [t.specialty], "users")),
    ...camps.filter((c) => c.featured).map((c) => toCard(c, "camps", "Camp", [c.campType, c.gender], "tent-tree")),
    ...tournaments.filter((t) => t.featured).map((t) => toCard(t, "tournaments", "Tournament", [t.level, t.format], "trophy")),
    ...tryouts.filter((t) => t.featured).map((t) => toCard(t, "tryouts", "Tryout", [t.tryoutType, t.gender], "calendar-check")),
    ...specialEvents.filter((e) => e.featured).map((e) => toCard(e, "special-events", "Event", [e.eventType, e.gender], "calendar")),
    ...players.filter((p) => p.featured).map((p) => toCard(p, "players", "Player", [p.position, p.level], "user-round-plus", p.playerName)),
    ...futsalTeams.filter((t) => t.featured).map((t) => toCard(t, "futsal", "Futsal", [t.level, t.format], "target")),
    ...scrimmages.filter((s) => s.featured).map((s) => toCard(s, "scrimmages", "Scrimmage", [s.level, s.ageGroup], "flag", s.teamName)),
    ...podcasts.filter((p) => p.featured).map((p) => toCard(p, "podcasts", "Podcast", [p.category], "mic")),
    ...youtubeChannels.filter((y) => y.featured).map((y) => toCard(y, "youtube-channels", "YouTube", [y.category], "square-play")),
    ...blogs.filter((b) => b.featured).map((b) => toCard(b, "blogs", "Blog", [b.category], "book-open")),
    ...facebookGroups.filter((f) => f.featured).map((f) => toCard(f, "facebook-groups", "Facebook group", [f.category], "users-round")),
    ...instagramPages.filter((i) => i.featured).map((i) => toCard(i, "instagram-pages", "Instagram", [i.category], "camera")),
    ...tiktokPages.filter((t) => t.featured).map((t) => toCard(t, "tiktok-pages", "TikTok", [t.category], "music-2")),
    ...services.filter((s) => s.featured).map((s) => toCard(s, "services", "Service", [s.category], "briefcase-business")),
    ...trainingApps.filter((a) => a.featured).map((a) => toCard(a, "training-apps", "App", [a.category], "smartphone")),
    ...soccerBooks.filter((b) => b.featured).map((b) => toCard(b, "books-and-authors", "Book", [b.category], "book-open")),
    ...photoVideoServices.filter((p) => p.featured).map((p) => toCard(p, "photo-video-services", "Photo & video", [p.category], "camera")),
  ].sort(() => Math.random() - 0.5);

  const sections: { title: string; href: string; cards: CardListing[] }[] = [
    { title: "Clubs", href: "/clubs", cards: sortFeaturedFirst(clubs).slice(0, 3).map((c) => toCard(c, "clubs", "Club", [c.level, c.gender], "shield")) },
    { title: "Teams", href: "/teams", cards: sortFeaturedFirst(teams).slice(0, 3).map((t) => toCard(t, "teams", "Team", [t.ageGroup, t.level, t.gender], "shirt")) },
    { title: "Tryouts", href: "/tryouts", cards: sortFeaturedFirst(tryouts).slice(0, 3).map((t) => toCard(t, "tryouts", "Tryout", [t.tryoutType, t.ageGroup, t.gender], "calendar-check")) },
    { title: "Camps", href: "/camps", cards: sortFeaturedFirst(camps).slice(0, 3).map((c) => toCard(c, "camps", "Camp", [c.campType, c.ageRange, c.gender], "tent-tree")) },
    { title: "Trainers", href: "/trainers", cards: sortFeaturedFirst(trainers).slice(0, 3).map((t) => toCard(t, "trainers", "Trainer", [t.specialty, t.priceRange], "users")) },
    { title: "Tournaments", href: "/tournaments", cards: sortFeaturedFirst(tournaments).slice(0, 3).map((t) => toCard(t, "tournaments", "Tournament", [t.level, t.format, t.ageGroups], "trophy")) },
  ].filter((s) => s.cards.length > 0);

  const [leadNews, ...restNews] = newsCarousel;

  return (
    <div className="sn-page">
      {/* <SitePopup /> */}

      {/* ── Hero ── */}
      <section className="sn-hero">
        <img
          className="sn-backdrop"
          src="/redesign/teammates-2040.webp"
          srcSet="/redesign/teammates-1080.webp 1080w, /redesign/teammates-2040.webp 2040w"
          sizes="(max-width:700px) 180vw, 100vw"
          width={2040}
          height={769}
          alt="Four teammates walking off the soccer field after practice"
          fetchPriority="high"
        />
        <div className="sn-wrap sn-hero-inner">
          <h1>Find a soccer team<br />your child will love<span>.</span></h1>
          <p>Explore local clubs, tryouts, camps and more.</p>
          <SnHeroSearch />
        </div>
      </section>

      <nav className="sn-wrap sn-shortcuts" aria-label="Popular categories">
        {SHORTCUTS.map(([label, href, icon]) => (
          <a key={href} href={href}><Icon name={icon} size={35} strokeWidth={1.7} /><span>{label}</span></a>
        ))}
      </nav>

      {/* ── Featured listings ── */}
      {featuredPool.length > 0 && (
        <section className="sn-wrap sn-feature">
          <SectionRow title="Featured listings" sub="Handpicked from across all categories" href="/search" linkLabel="Search all listings" />
          <div className="sn-cards">
            {featuredPool.slice(0, 6).map((l) => <GridCard key={l.href} l={l} />)}
          </div>
        </section>
      )}

      {/* ── Soccer News (same live feeds as before: ESPN, BBC, FourFourTwo, 90min, SoccerAmerica, PrepSoccer + more) ── */}
      {leadNews && (
        <section className="sn-wrap sn-feature" aria-labelledby="sn-news-title">
          <div className="sn-row">
            <div>
              <h2 id="sn-news-title" className="sn-h2">Soccer News</h2>
              <p>Latest headlines from top soccer sources</p>
            </div>
          </div>
          <div className="sn-news">
            <a className="sn-news-lead" href={leadNews.link} target="_blank" rel="noopener noreferrer">
              <div className="sn-visual"><img src={leadNews.imageUrl} alt="" loading="lazy" /></div>
              <div className="sn-cardbody">
                <span className="sn-source">{leadNews.source} <time dateTime={leadNews.publishedAt.toISOString()}>{fmtDate(leadNews.publishedAt)}</time></span>
                <h3>{decode(leadNews.title)}</h3>
                {leadNews.description && <p className="sn-snippet">{decode(leadNews.description)}</p>}
              </div>
            </a>
            <div className="sn-news-list">
              {restNews.slice(0, 5).map((a, i) => (
                <a key={i} className="sn-news-item" href={a.link} target="_blank" rel="noopener noreferrer">
                  <div className="sn-visual"><img src={a.imageUrl} alt="" loading="lazy" /></div>
                  <div className="min-w-0">
                    <span className="sn-source">{a.source} <time dateTime={a.publishedAt.toISOString()}>{fmtDate(a.publishedAt)}</time></span>
                    <h3>{decode(a.title)}</h3>
                  </div>
                </a>
              ))}
            </div>
          </div>
          {(restNews.length > 5 || newsLinks.length > 0) && (
            <div className="sn-news-more">
              {[...restNews.slice(5), ...newsLinks].slice(0, 8).map((a, i) => (
                <a key={i} href={a.link} target="_blank" rel="noopener noreferrer">
                  <span className="sn-source shrink-0">{a.source}</span>
                  <span className="flex-1">{decode(a.title)}</span>
                  <small>{fmtDate(a.publishedAt)}</small>
                </a>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ── Category sections (real listings, featured first) ── */}
      {sections.map((s) => (
        <section key={s.href} className="sn-wrap sn-feature">
          <SectionRow title={s.title} href={s.href} linkLabel={`View all ${s.title.toLowerCase()}`} />
          <div className="sn-cards">{s.cards.map((l) => <GridCard key={l.href} l={l} />)}</div>
        </section>
      ))}

      {/* ── After the first practice ── */}
      <section className="sn-wrap sn-family">
        <img
          src="/redesign/first-practice-1240.webp"
          srcSet="/redesign/first-practice-620.webp 620w, /redesign/first-practice-1240.webp 1240w"
          sizes="(max-width:740px) 96vw, 46vw"
          width={1240}
          height={827}
          alt="A young player and her mom talking after practice"
          loading="lazy"
        />
        <div>
          <div className="sn-eyebrow">After the first practice</div>
          <h2>“Can I come back next week?”</h2>
          <p>That’s what you want to hear on the ride home. Before you sign up for a season, ask the coach if your child can join a practice.</p>
          <a className="sn-btn sn-secondary" href="/blog/questions-before-joining-club">5 questions to ask before joining a club <Icon name="arrow-right" size={18} /></a>
        </div>
      </section>

      {/* ── Inside Scoop podcast ── */}
      {latestEpisode && (
        <section className="sn-wrap sn-feature">
          <SectionRow title="The Inside Scoop Podcast" href="/podcasts/the-inside-scoop-podcast" linkLabel="All episodes" />
          <a className="sn-pod-teaser" href={latestEpisode.link} target="_blank" rel="noopener noreferrer">
            <img src={latestEpisode.imageUrl} alt="" loading="lazy" />
            <div>
              <div className="sn-eyebrow">Latest episode · {fmtDate(latestEpisode.publishedAt)}{latestEpisode.duration ? ` · ${latestEpisode.duration}` : ""}</div>
              <h3>{latestEpisode.title}</h3>
              {latestEpisode.description && <p className="sn-snippet">{latestEpisode.description}</p>}
              <span className="sn-btn mt-5"><Icon name="play" size={18} /> Listen now</span>
            </div>
          </a>
        </section>
      )}

      {/* ── Community posts ── */}
      {communityPosts.length > 0 && (
        <section className="sn-wrap sn-feature">
          <SectionRow title="From the community" href="/blogs" linkLabel="View all" />
          <div className="sn-cards">
            {communityPosts.slice(0, 3).map((post) => {
              const yt = post.videoUrl?.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]+)/);
              const img = post.ogImageUrl || post.imageUrl || (yt ? `https://img.youtube.com/vi/${yt[1]}/hqdefault.jpg` : null);
              return (
                <article key={post.id} className="sn-card">
                  <a href={`/posts/${post.slug || post.id}`}>
                    <div className={`sn-visual ${realImage(img) ? "" : "sn-empty"}`}>
                      {realImage(img) ? <img src={img!} alt="" loading="lazy" /> : <span className="sn-monogram"><Icon name="newspaper" size={34} strokeWidth={1.5} /></span>}
                    </div>
                    <div className="sn-cardbody">
                      <span className="sn-tag">Post</span>
                      <h3>{post.title}</h3>
                      <p className="sn-snippet">{plainText(post.body, 22)}</p>
                      <p className="sn-date">{new Date(post.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
                    </div>
                  </a>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Every category ── */}
      <section className="sn-wrap sn-feature">
        <SectionRow title="More to explore" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 border-t border-[var(--sn-line)]">
          {ALL_CATEGORIES.map(([label, href, icon]) => (
            <a key={href} href={href} className="flex items-center gap-3 py-4 border-b border-[var(--sn-line)] font-bold hover:text-[#c72532]">
              <Icon name={icon} size={20} className="text-[var(--sn-red)]" />{label}
            </a>
          ))}
        </div>
      </section>

      <section className="sn-wrap sn-feature"><AnytimeInlineCTA /></section>

      <ListCTA />
      <div className="h-16" />
    </div>
  );
}
