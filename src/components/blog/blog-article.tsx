// Shared magazine article template for every blog post on Soccer Near Me and MyGuestPlayers
// (Neil 2026-12-21, "Blog Redesign" standards). Both sites render posts through this one component;
// each keeps its own header, footer, logo and analytics from its page frame.
//
// Reading order: category tab, one H1, byline + dates, the existing 16:9 lead image, the opening
// answer, one Free Skill Moves row, the numbered contents, the numbered sections (with at most one
// resource/gear row and one site action between them, never stacked), then "You may also like".
import { PICKS, pickHref, isAmazon, type Pick } from "@/lib/amazon-picks";
import { escapeHtml, fillSlots, planSlots, type PreparedArticle } from "@/lib/blog/article-html";
import { words, type Rec } from "@/lib/blog/recommendations";
import { TocFocus } from "./toc-focus";
import { TablePager } from "./table-pager";
import { TableCards } from "./table-cards";
import { AcademyHero } from "./academy-hero";
import { AcademySearch } from "./academy-search";
import { EcnlHero } from "./ecnl-hero";
import type { EcnlGender } from "@/data/ecnl-clubs";
import { EcnlMap } from "./ecnl-map";
import { EcnlClubHero } from "./ecnl-club-hero";
import type { EcnlSide } from "@/data/ecnl-profiles";
import { ecnlMapClubs, ecnlMapSide } from "@/data/ecnl-map";
import { WorldHero } from "./world-hero";
import { WorldSearch } from "./world-search";
import { WorldMap } from "./world-map";
import { CanadaHero } from "./canada-hero";
import { CanadaMap } from "./canada-map";
import { HbcuHero } from "./hbcu-hero";
import { HbcuMap } from "./hbcu-map";
import { HBCU_SCHOOLS } from "@/data/hbcu-soccer";
import "./hbcu.css";
import { NplHero } from "./npl-hero";
import { NplMap } from "./npl-map";
import { TournamentHero } from "./tournament-hero";
import { TournamentMap, TournamentWorldList } from "./tournament-map";
import { TOURNAMENTS, TOURNAMENT_TYPES, isTournamentPillar, tournamentDots, tournamentLogo } from "@/data/tournaments";
import { GaHero } from "./ga-hero";
import { GA_LABEL, gaMapClubs } from "@/data/ga-profiles";
import { IndepHero } from "./indep-hero";
import { IndepSearch } from "./indep-search";
import { indepCrest, indepMapClubs } from "@/data/mlsnext-independent";
import { IndepCrest as ClubCrest } from "./indep-crest";
import ListenButton from "@/components/listen-button";
import "./blog-article.css";
import "./camps.css";


const AST = "https://www.anytime-soccer.com";
export const DISCLOSURE = "As an Amazon Associate we earn from qualifying purchases.";

type CtaKind = "skill" | "resources" | "picks";
const CTAS: Record<CtaKind, [string, string, string, string]> = {
  skill: ["<em class=\"bl-num1001\">1,001</em> Free Skill Moves", "Watch moves", `${AST}/moves`, "/blog-cta/skill-moves.webp"],
  resources: ["Free Soccer Resources", "Explore", `${AST}/free-resource-hub`, "/blog-cta/free-resources.webp"],
  picks: ["Our Gear Picks", "View picks", `${AST}/our-picks`, "/blog-cta/gear-picks.webp"],
};

/** One compact row: thumbnail, bold title, red action. The whole row is one link. */
export function ctaHtml(kind: CtaKind): string {
  const [label, verb, href, img] = CTAS[kind];
  return `<aside class="bl-cta" data-kind="${kind}"><a class="bl-cta-link" href="${href}"><img src="${img}" alt="" width="110" height="62" loading="lazy" decoding="async"><b>${label}</b><span>${verb} <span aria-hidden="true">→</span></span></a></aside>`;
}

/** Soccer Near Me youth club rankings row (same look as Free Skill Moves), placed mid-article on every
 *  post (Neil 2026-12-23). Soccer Near Me links it relatively, MyGuestPlayers to the full URL. */
export const RANKINGS_URL = "https://myguestplayers.com/rankings";
export function rankingsHtml(href: string): string {
  return `<aside class="bl-cta" data-kind="rankings"><a class="bl-cta-link" href="${href}"><img src="/blog-cta/rankings.webp" alt="" width="110" height="62" loading="lazy" decoding="async"><b>How does your club rank?</b><span>See rankings <span aria-hidden="true">→</span></span></a></aside>`;
}
/** True when the post already promotes the rankings in a button or box (a plain in-text link is fine). */
export function hasRankingsCta(html: string): boolean {
  const re = /<a\b([^>]*href=["'](?:https?:\/\/(?:www\.)?soccer-near-me\.com)?\/rankings[^"']*["'][^>]*)>/gi;
  for (const m of html.matchAll(re)) {
    if (/class=["'][^"']*(btn|button|cta)/i.test(m[1])) return true;
    const before = html.slice(Math.max(0, (m.index ?? 0) - 600), m.index);
    const box = before.search(/<(?:div|aside|section)\b[^>]*class=["'][^"']*(?:cta|callout|promo)[^"']*["'][^>]*>(?![\s\S]*<\/(?:div|aside|section)>)/i);
    if (box >= 0) return true;
  }
  return false;
}
/** The slot closest to ~45% of the article body, so the rankings card sits mid-article. */
function middleSlot(body: string, slots: number[]): number | null {
  let best: number | null = null;
  let bestD = Infinity;
  for (const s of slots) {
    const at = body.indexOf(`<!--bl-slot-${s}-->`);
    if (at < 0) continue;
    const d = Math.abs(at / body.length - 0.45);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

export type SiteAction = { title: string; label: string; href: string };
function actionHtml(a: SiteAction): string {
  return `<aside class="bl-cta bl-act" data-kind="action"><a class="bl-cta-link" href="${escapeHtml(a.href)}"><b>${escapeHtml(a.title)}</b><span>${escapeHtml(a.label)} <span aria-hidden="true">→</span></span></a></aside>`;
}

/** Up to `n` catalog products that match the article's own words (no filler when nothing matches). */
export function matchedPicks(text: string, n: number, min = 1, title = ""): Pick[] {
  const hay = ` ${words(text).join(" ")} `;
  const head = ` ${words(title).join(" ")} `;
  // A product named in the title ("soccer balls", "rebounders") ranks first.
  const named = (p: Pick) => (words(p.name).some((w) => w.length > 3 && head.includes(` ${w.replace(/s$/, "")}`)) ? 2 : 0);
  return PICKS.map((p) => ({ p, s: p.kw.reduce((s, k) => (hay.includes(` ${k.toLowerCase()}`) ? s + 1 : s), 0) + named(p) }))
    .filter((x) => x.s >= min)
    .sort((a, b) => b.s - a.s || Number(!!b.p.image && !b.p.stock) - Number(!!a.p.image && !a.p.stock))
    .slice(0, n)
    .map((x) => x.p);
}

function gearHtml(picks: Pick[]): string {
  const items = picks
    .map((p) => {
      const rel = isAmazon(p) ? "sponsored nofollow noopener" : "noopener";
      const img = p.image ? `<img src="${escapeHtml(p.image)}" alt="" width="84" height="84" loading="lazy" decoding="async">` : "";
      return `<a class="bl-product" href="${escapeHtml(pickHref(p))}" target="_blank" rel="${rel}">${img}<span><b>${escapeHtml(p.name)}</b>${escapeHtml(p.why)}<em>${isAmazon(p) ? "View on Amazon" : "See the book"} <span aria-hidden="true">→</span></em></span></a>`;
    })
    .join("");
  return `<aside class="bl-gear" aria-label="Recommended gear"><p class="bl-earn">${DISCLOSURE}</p>${ctaHtml("picks")}<div class="bl-products">${items}</div></aside>`;
}

export type BlogArticleProps = {
  site: "snm" | "mgp";
  title: string;
  category: string;
  categoryHref?: string;
  author: { name: string; type: "Person" | "Organization"; url?: string; logo?: string };
  datePublished: string | null; // YYYY-MM-DD
  dateModified?: string | null;
  readTime?: string;
  hero: { src: string; ldSrc?: string; alt: string; width?: number; height?: number } | null;
  /** Shared photo header (Neil 2026-12-21): navy title panel + widescreen photo. Replaces the lead
   *  image and the plain H1 when the post has a mapped photo (src/data/blog-headers.ts). */
  banner?: { src: string; src960: string; ldSrc: string; alt: string } | null;
  prepared: PreparedArticle;
  description: string;
  canonical: string;
  blogHref: string;
  breadcrumbs: { name: string; url: string }[];
  publisher: { name: string; url: string; logo: string };
  recs: Rec[];
  /** One card to the blog hub in place of the "You may also like" grid (MyGuestPlayers, Neil 2026-12-24). */
  hub?: { href: string; title: string; text: string; cta: string } | null;
  action: SiteAction;
  gear: boolean;
  /** Words used to match catalog products to the post. */
  topicText: string;
  backLabel?: string;
  /** MLS academy posts (Neil 2026-12-23): "pillar" gets the stadium hero + search in place of the
   *  lead image; "guide" gets the compact academy search near the top. */
  academy?: { mode: "pillar" | "guide"; slug: string } | null;
  /** ECNL clubs pillar posts (Neil 2026-12-24): the ECNL hero + club search in place of the lead image. */
  ecnl?: EcnlGender | null;
  /** ECNL club guide posts (Neil 2026-12-24): the club's header art as the cover (or the generic art
   *  with the club name printed on it), and a link to the club's profile page under it. */
  ecnlClub?: { side: EcnlSide; name: string; line: string; profileHref: string } | null;
  /** World top academies posts (Neil 2026-12-24): the two pillars ("pillar", "ranking") get the world
   *  hero + search in place of the lead image and the academy map; each "guide" gets the compact search. */
  world?: { mode: "pillar" | "ranking" | "guide"; slug: string } | null;
  /** College soccer in Canada pillar (Neil 2026-12-24): the Canada hero + program search in place of
   *  the lead image, and the program map above the article body. */
  canada?: boolean;
  /** HBCU soccer pillar (Neil 2026-12-24): the HBCU hero + school search in place of the lead image,
   *  and the program map above the article. */
  hbcu?: boolean;
  /** NPL pillar post (Neil 2026-12-24): the NPL hero + league/club search in place of the lead image, and the club map. */
  npl?: boolean;
  /** Girls Academy clubs pillar (Neil 2026-12-24): the GA hero + club search in place of the lead
   *  image, and the GA club map above the article body. */
  ga?: boolean;
  /** Independent MLS NEXT academies (Neil 2026-12-24): the pillar gets its hero + search in place of the
   *  lead image and the club map; each top-10 "guide" gets the compact search and its profile link. */
  indep?: { mode: "pillar" | "guide"; slug: string; profileHref?: string; name?: string } | null;
};

const US_TYPES = TOURNAMENT_TYPES.map((x) => x.t).filter((t) => t !== "International tournament");

// Visible length of a title (entities count as one character), for the header's .long size.
function titleLength(t: string): number {
  return t.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, "x").trim().length;
}

export function dateLabel(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(`${iso}T12:00:00Z`);
  return isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

// Neil 2026-12-28: posts with the new titled thumbnails open like anytime-soccer.com posts: category tab, title,
// byline, then the thumbnail full width. The older navy panel + stock photo header would hide the thumbnail.
const TITLED_THUMB = /\/images\/blog\/thumbs\//;

export function BlogArticle(props: BlogArticleProps) {
  const p: BlogArticleProps = props.hero && TITLED_THUMB.test(props.hero.src) ? { ...props, banner: null } : props;
  const prep = p.prepared;
  // ECNL clubs pillars (MGP): interactive club map above the article body.
  const mapSide = p.site === "mgp" ? ecnlMapSide(p.canonical) : null;
  // Youth tournaments pillar (MGP, Neil 2026-12-24): tournament hero + search, US map and world list.
  const tourney = p.site === "mgp" && isTournamentPillar(p.canonical);
  // Calls to action inside the body: resources (or gear picks on gear posts), then the site's own
  // action, then matched products on long non-gear posts. Each at least a section apart.
  const picks = matchedPicks(p.topicText, 2, p.gear ? 1 : 2, p.title);
  const queue: string[] = [];
  if (p.gear && picks.length) queue.push(gearHtml(picks));
  else queue.push(ctaHtml("resources"));
  queue.push(actionHtml(p.action));
  if (!p.gear && picks.length) queue.push(gearHtml(picks));
  // Shorter posts carry at most two in-body rows.
  if (prep.words < 900) queue.length = Math.min(queue.length, 2);
  const rankHref = p.site === "snm" ? "/rankings" : RANKINGS_URL;
  const showRank = !hasRankingsCta(prep.body) && !(prep.lead && hasRankingsCta(prep.lead));
  const rankSlot = showRank ? middleSlot(prep.body, prep.slots) : null;
  // The other rows keep their spacing and never share the rankings slot.
  const slots = planSlots(rankSlot == null ? prep : { ...prep, slots: prep.slots.filter((s) => s !== rankSlot) }, queue.length);
  const fill: Record<number, string> = {};
  slots.forEach((s, i) => (fill[s] = queue[i]));
  if (rankSlot != null) fill[rankSlot] = rankingsHtml(rankHref);
  // Posts without a free slot between sections get the card at the end of the article.
  const story = fillSlots(prep.body, fill) + (showRank && rankSlot == null ? rankingsHtml(rankHref) : "");
  const showsPicks = slots.some((_, i) => queue[i].includes("bl-gear"));
  const needsTopDisclosure = prep.hasAffiliateLinks && !prep.hasDisclosure;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${p.canonical}#article`,
        headline: p.title.slice(0, 110),
        description: p.description,
        ...(p.banner ? { image: [p.banner.ldSrc] } : p.hero ? { image: [p.hero.ldSrc ?? p.hero.src] } : {}),
        ...(p.datePublished ? { datePublished: p.datePublished, dateModified: p.dateModified || p.datePublished } : {}),
        author: { "@type": p.author.type, name: p.author.name, ...(p.author.url ? { url: p.author.url } : {}), ...(p.author.logo ? { logo: { "@type": "ImageObject", url: p.author.logo } } : {}) },
        publisher: { "@type": "Organization", name: p.publisher.name, url: p.publisher.url, logo: { "@type": "ImageObject", url: p.publisher.logo } },
        mainEntityOfPage: { "@type": "WebPage", "@id": p.canonical },
        url: p.canonical,
        articleSection: p.category,
        wordCount: prep.words,
        inLanguage: "en-US",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: p.breadcrumbs.map((b, i) => ({ "@type": "ListItem", position: i + 1, name: b.name, item: b.url })),
      },
    ],
  };

  const published = dateLabel(p.datePublished);
  const modified = p.dateModified && p.dateModified !== p.datePublished ? dateLabel(p.dateModified) : "";

  return (
    <div className={`bl bl-${p.site}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <TocFocus />
      <TablePager />
      <TableCards />
      {p.academy?.mode === "pillar" && <AcademyHero />}
      {p.ecnl && <EcnlHero gender={p.ecnl} />}
      {p.world && p.world.mode !== "guide" && <WorldHero mode={p.world.mode} />}
      {p.canada && <CanadaHero />}
      {p.hbcu && <HbcuHero />}
      {p.npl && <NplHero />}
      {tourney && <TournamentHero />}
      {p.ga && <GaHero />}
      {p.indep?.mode === "pillar" && <IndepHero />}
      <div className="bl-wrap">
        <article className="bl-article">
          <header className={`bl-head${p.banner ? " bl-head-banner" : ""}`}>
            {p.banner ? (
              <>
                <nav className="bl-crumbs" aria-label="Breadcrumb">
                  <a href={p.blogHref}><span aria-hidden="true">‹ </span>{p.backLabel ?? "Blog"}</a>
                </nav>
                <div className="soccer-header">
                  <div className="copy">
                    {p.category && (p.categoryHref ? <a className="section" href={p.categoryHref}>{p.category}</a> : <span className="section">{p.category}</span>)}
                    <h1 className={titleLength(p.title) > 44 ? "long" : undefined}>{p.title}</h1>
                  </div>
                  <div className="art">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.banner.src} srcSet={`${p.banner.src960} 960w, ${p.banner.src} 1600w`} sizes="(max-width: 700px) 100vw, 640px" width={1600} height={900} alt={p.banner.alt} fetchPriority="high" decoding="async" />
                  </div>
                </div>
              </>
            ) : (
              <>
                <nav className="bl-crumbs" aria-label="Breadcrumb">
                  <a href={p.blogHref}>{p.backLabel ?? "Blog"}</a>
                  <span aria-hidden="true">/</span>
                  {p.categoryHref ? <a className="bl-tab" href={p.categoryHref}>{p.category}</a> : <span className="bl-tab">{p.category}</span>}
                </nav>
                <h1 className="bl-h1">{p.title}</h1>
              </>
            )}
            {prep.dek && <p className="bl-dek">{prep.dek}</p>}
            <p className="bl-meta">
              <span>By {p.author.url ? <a href={p.author.url}>{p.author.name}</a> : p.author.name}</span>
              {published && (<><span aria-hidden="true"> · </span><span>Published <time dateTime={p.datePublished!}>{published}</time></span></>)}
              {modified && (<><span aria-hidden="true"> · </span><span>Updated <time dateTime={p.dateModified!}>{modified}</time></span></>)}
              {p.readTime && (<><span aria-hidden="true"> · </span><span>{p.readTime.replace(/\s*read$/i, "")} read</span></>)}
              {/* Read-aloud on every post (Neil approved 2026-12-25): title + article body only. */}
              <span aria-hidden="true"> · </span>
              <ListenButton variant="discreet" target=".bl-article .bl-head h1, .bl-article .bl-lead, .bl-article .bl-story" />
            </p>
            {needsTopDisclosure && <p className="bl-earn bl-earn-top">{DISCLOSURE}</p>}
          </header>

          {p.hero && !p.banner && p.ecnlClub && (
            <>
              <EcnlClubHero variant="cover" side={p.ecnlClub.side} name={p.ecnlClub.name} line={p.ecnlClub.line} art={p.hero.src} alt={p.hero.alt} />
              <p className="ech-profile"><a href={p.ecnlClub.profileHref}>{p.ecnlClub.name} club profile: rank, stats and map ›</a></p>
            </>
          )}

          {p.hero && !p.banner && p.academy?.mode !== "pillar" && !p.ecnl && !p.ga && !p.ecnlClub && !(p.world && p.world.mode !== "guide") && !tourney && p.indep?.mode !== "pillar" && !p.npl && !p.hbcu && !p.canada && (
            <figure className="bl-cover">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.hero.src} alt={p.hero.alt} width={p.hero.width ?? 1280} height={p.hero.height ?? 720} fetchPriority="high" decoding="async" />
            </figure>
          )}

          {p.academy?.mode === "guide" && (
            <div className="ac-guide">
              <p className="ac-guide-label">Find another MLS academy</p>
              <AcademySearch compact current={p.academy.slug} />
            </div>
          )}

          {p.world?.mode === "guide" && (
            <div className="ac-guide">
              <p className="ac-guide-label">Find another top academy</p>
              <WorldSearch compact current={p.world.slug} />
            </div>
          )}

          {p.indep?.mode === "guide" && (
            <div className="ac-guide">
              {p.indep.profileHref && <p className="ech-profile"><ClubCrest src={indepCrest(p.indep.slug)} name={p.indep.name ?? ""} size={32} /><a href={p.indep.profileHref}>{p.indep.name} club profile: rank, stats and map ›</a></p>}
              <p className="ac-guide-label">Find another independent MLS NEXT academy</p>
              <IndepSearch compact current={p.indep.slug} />
            </div>
          )}

          {mapSide && <EcnlMap clubs={ecnlMapClubs(mapSide)} gender={mapSide} />}
          {p.indep?.mode === "pillar" && (
            <EcnlMap
              clubs={indepMapClubs()}
              gender="boys"
              text={{ title: "Map of the independent MLS NEXT academies", label: "Independent MLS NEXT", filter: "State", allLabel: "All states", metaSuffix: "", topN: 10, topLabel: "Top 10 (club guide)", restLabel: "Every other ranked club" }}
            />
          )}
          {p.world && p.world.mode !== "guide" && <WorldMap />}
          {p.canada && <CanadaMap />}
          {p.hbcu && <HbcuMap schools={HBCU_SCHOOLS} />}
          {p.npl && <NplMap title="Map of N1 clubs (formerly NPL)" />}
          {tourney && (
            <>
              <TournamentMap dots={tournamentDots()} types={US_TYPES} />
              <TournamentWorldList rows={TOURNAMENTS.filter((t) => t.co !== "USA").map((t) => ({ s: t.s, n: t.n, c: t.c, co: t.co, m: t.m, lg: tournamentLogo(t.s) ?? "" }))} />
            </>
          )}
          {p.ga && <EcnlMap clubs={gaMapClubs()} gender="girls" label={GA_LABEL} topKey="Top 25" />}

          <div className={`bl-body${prep.toc.length ? "" : " bl-notoc"}`}>
            {prep.lead && <p className="bl-lead" dangerouslySetInnerHTML={{ __html: prep.lead }} />}
            <div className="bl-first" dangerouslySetInnerHTML={{ __html: ctaHtml("skill") }} />
            {prep.toc.length > 0 && (
              <nav className="bl-toc" aria-labelledby="bl-toc-title">
                <b id="bl-toc-title">In this article</b>
                <ol>
                  {prep.toc.map((t) => (
                    <li key={t.id}><a href={`#${t.id}`}>{t.label}</a></li>
                  ))}
                </ol>
              </nav>
            )}
            <div className="bl-story" data-picks={showsPicks ? "1" : undefined} dangerouslySetInnerHTML={{ __html: story }} />
            {p.site === "mgp" && <BooksCard disclosed={needsTopDisclosure || prep.hasDisclosure || showsPicks} />}
          </div>
        </article>

        {p.hub ? (
          <nav className="bl-hub" aria-label="Blog">
            <a href={p.hub.href}>
              <span><b>{p.hub.title}</b><small>{p.hub.text}</small></span>
              <span className="bl-hub-go">{p.hub.cta} ›</span>
            </a>
          </nav>
        ) : p.recs.length > 0 && (
          <nav className="bl-related" aria-labelledby="bl-related-title">
            <h2 id="bl-related-title">You may also like</h2>
            <div className="bl-grid">
              {p.recs.map((r) => (
                <a key={r.href} className="bl-rec" href={r.href} {...(r.external ? { target: "_blank", rel: "noopener" } : {})}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.image} alt="" width={384} height={216} loading="lazy" decoding="async" />
                  <span>
                    <small>{r.kind}</small>
                    {r.title}
                  </span>
                </a>
              ))}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}

// "Best soccer books for kids." card at the end of every MyGuestPlayers article (Neil 2026-12-26).
// Two books, no ratings or reviews. The Academy is an Amazon affiliate link (disclosure under the
// card unless the page already shows one).
type Book = { title: string; author: string; line: string; href: string; image: string | null; action: string; amazon: boolean };

const BOOKS: Book[] = [
  {
    title: "England or Bust! Book 1: Benched",
    author: "Neil Crawford",
    line: "A soccer story for young players, from the England or Bust! series.",
    href: "/books-and-authors/england-or-bust-book-series-the-driveway-dream",
    image: "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/1795038211925-zav1jd.jpg",
    action: "See the book",
    amazon: false,
  },
  {
    title: "The Academy",
    author: "T.Z. Layton",
    line: "Book 1 of 7. #1 Best Seller in Children\u2019s Soccer Books.",
    href: "https://link.amazon/B02gev5lL",
    image: "/books/the-academy-flyer.jpg",
    action: "View on Amazon",
    amazon: true,
  },
];

function BooksCard({ disclosed }: { disclosed: boolean }) {
  return (
    <aside className="bl-books" aria-labelledby="bl-books-title">
      <h2 id="bl-books-title">Best soccer books for kids.</h2>
      <ul>
        {BOOKS.map((b) => (
          <li key={b.title}>
            <div className="bl-bk-cover">
              {b.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={b.image} alt={`${b.title} cover`} width={1600} height={900} loading="lazy" decoding="async" />
              ) : (
                <span className="bl-bk-tile" aria-hidden="true"><b>{b.title}</b><small>{b.author}</small></span>
              )}
            </div>
            <div className="bl-bk-text">
              <b className="bl-bk-title">{b.title}</b>
              <span className="bl-bk-author">by {b.author}</span>
              <p>{b.line}</p>
              <a className="bl-bk-btn" href={b.href} {...(b.amazon ? { target: "_blank", rel: "sponsored noopener" } : {})}>{b.action}</a>
            </div>
          </li>
        ))}
      </ul>
      {!disclosed && <p className="bl-earn">{DISCLOSURE}</p>}
    </aside>
  );
}
