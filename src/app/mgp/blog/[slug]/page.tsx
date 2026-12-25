import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBlogPostBySlug } from "@/lib/db";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { BlogArticle } from "@/components/blog/blog-article";
import { prepareArticleHtml } from "@/lib/blog/article-html";
import { isoDate, mgpAction, mgpAudience } from "@/lib/blog/site-meta";
import { MGP_BLOG_CATEGORY } from "@/lib/mgp-blog";
import { getMgpArticle, getMgpArticles, type MgpArticle } from "@/lib/mgp-blog-posts";
import { MGP_AUTHOR, MGP_LOGO, MGP_ORIGIN, mgpMetadata } from "@/lib/mgp-metadata";
import { MGP_HEADERS, headerBanner, isGenericCover } from "@/data/blog-headers";
import { mlsAcademyMode, mlsSocialImage } from "@/data/mls-academies";
import { ecnlPillar } from "@/data/ecnl-clubs";
import { TOURNAMENT_ART, TOURNAMENT_PILLAR } from "@/data/tournaments";
import { ECNL_LABEL, ecnlClubArt, ecnlPlace, ecnlProfileForGuide, ecnlProfilePath, linkEcnlPillarRows } from "@/data/ecnl-profiles";
import { worldAcademyMode } from "@/data/world-academies";
import { CANADA_PILLAR_SLUG, CANADA_SOCIAL, addCanadaCrests } from "@/data/canada-college";
import { HBCU_PILLAR_SLUG, addHbcuCrests } from "@/data/hbcu-soccer";
import { NPL_SOCIAL, addMissingNplRows, isNplPillar, nplLeague } from "@/data/npl";
import { collegeHeader, collegeSocialImage } from "@/data/college-soccer";
import { PILLAR_ART, guideSocialImage } from "@/data/guide-banners";
import { CAMP_ART, CAMP_PILLAR } from "@/data/camps";
import { pyramidHero, pyramidSocial } from "@/data/us-soccer-pyramid";
import { clubSoccerHero, clubSoccerSocial } from "@/data/college-club-soccer";
import { GA_ART, isGaPillar, linkGaPillarRows } from "@/data/ga-profiles";
import { INDEP_PILLAR_SLUG, addIndepCrests, indepArt, indepForGuide, indepMode, indepProfilePath } from "@/data/mlsnext-independent";
import { BestFit } from "@/components/best-fit/best-fit";
import { bestFitForSlug } from "@/lib/best-fit/match";
import { withBestFitCard } from "@/lib/best-fit/card";
// Soccer Near Me posts (any category but Guest Play) moved here in the merge (2026-12-25): same slug, the
// Soccer Near Me magazine template, inside the MyGuestPlayers frame.
import SnmBlogDetailPage, { generateMetadata as snmBlogMetadata } from "@/app/blog/[slug]/page";

export const revalidate = 600;
type Props = { params: Promise<{ slug: string }> };

// The launch articles are built at deploy time; DB "Guest Play" posts render on request.
export function generateStaticParams() {
  return getMgpArticles().map((a) => ({ slug: a.slug }));
}

// Launch articles keep a named guest author (e.g. the training apps post); otherwise the brand.
function mdAuthor(a: MgpArticle) {
  const n = (a.author || "").trim();
  return n && n !== "MyGuestPlayers" && n !== "Neil Crawford" ? { name: n, type: "Person" as const } : MGP_AUTHOR;
}

function articleMetadata(a: MgpArticle): Metadata {
  const url = `${MGP_ORIGIN}/blog/${a.slug}`;
  const title = `${a.metaTitle} | MyGuestPlayers`;
  const image = { url: `${MGP_ORIGIN}${a.image}`, width: a.imageWidth, height: a.imageHeight, alt: a.imageAlt };
  return {
    title: { absolute: title },
    description: a.metaDescription,
    alternates: { canonical: url },
    authors: [mdAuthor(a).name === MGP_AUTHOR.name ? { name: MGP_AUTHOR.name, url: MGP_AUTHOR.url } : { name: mdAuthor(a).name }],
    openGraph: { title, description: a.metaDescription, url, siteName: "MyGuestPlayers", type: "article", publishedTime: a.date, modifiedTime: a.date, authors: [mdAuthor(a).name], section: a.category, images: [image] },
    twitter: { card: "summary_large_image", title, description: a.metaDescription, images: [{ url: image.url, alt: image.alt }] },
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = getMgpArticle(slug);
  if (article) return articleMetadata(article);
  const post = await getBlogPostBySlug(slug).catch(() => null);
  if (!post) return {};
  if (post.category !== MGP_BLOG_CATEGORY) return snmBlogMetadata({ params });
  const meta = mgpMetadata({ host: "mgp", path: `/blog/${slug}`, title: post.title, description: post.excerpt, image: "home" });
  // A stock cover gives way to the header photo (Neil 2026-12-21).
  const banner = headerBanner(MGP_HEADERS, slug, MGP_ORIGIN);
  const ecnlSide = ecnlPillar(slug);
  // ECNL club guides: Neil's club header art carries the name; its -social.jpg is the share card.
  const guideOf = ecnlProfileForGuide(slug);
  const guideArt = guideOf ? ecnlClubArt(guideOf.side, guideOf.club) : null;
  const ecnlCard = guideArt ? { url: `${MGP_ORIGIN}${guideArt.social}`, width: 1200, height: 630 } : null;
  // World academy posts: each cover has a 1200x630 "-social.jpg" twin next to it.
  const worldSocial = worldAcademyMode(slug) && post.coverImage?.endsWith(".jpg") ? { url: post.coverImage.replace(/\.jpg$/, "-social.jpg"), width: 1200, height: 630 } : null;
  const tourneyCard = slug === TOURNAMENT_PILLAR ? { url: `${MGP_ORIGIN}${TOURNAMENT_ART.social}`, width: 1200, height: 630 } : null;
  // Girls Academy pillar: Neil's 1200x630 social art (headline baked in).
  const gaSocial = isGaPillar(slug) ? { url: GA_ART.social, width: 1200, height: 630 } : null;
  // Independent MLS NEXT posts: Neil's 1200x630 share art (public/blog-mlsnext), whatever the DB cover says.
  const indepShare = indepArt(slug);
  const indepSocial = indepShare ? { url: `${MGP_ORIGIN}${indepShare.social}`, width: 1200, height: 630 } : null;
  // Youth soccer camps pillar: Neil's 1200x630 titled share art.
  const campCard = slug === CAMP_PILLAR ? { url: `${MGP_ORIGIN}${CAMP_ART.social}`, width: 1200, height: 630 } : null;
  const social = mlsSocialImage(slug) ?? indepSocial ?? collegeSocialImage(slug) ?? ecnlCard ?? tourneyCard ?? campCard ?? pyramidSocial(slug, MGP_ORIGIN) ?? clubSoccerSocial(slug, MGP_ORIGIN) ?? (ecnlSide ? { url: (ecnlSide === "girls" ? PILLAR_ART.ecnlGirls : PILLAR_ART.ecnlBoys).social, width: 1200, height: 630 } : null) ?? worldSocial ?? gaSocial ?? (isNplPillar(slug) ? { url: `${MGP_ORIGIN}${NPL_SOCIAL}`, width: 1200, height: 630 } : null) ?? (slug === HBCU_PILLAR_SLUG ? { url: `${MGP_ORIGIN}${PILLAR_ART.hbcu.social}`, width: 1200, height: 630 } : null) ?? guideSocialImage(slug) ?? (slug === CANADA_PILLAR_SLUG ? CANADA_SOCIAL : null);
  const image = social
    ? { ...social, alt: post.title }
    : banner && isGenericCover(post.coverImage)
    ? { url: banner.ldSrc, width: 1600, height: 900, alt: banner.alt }
    : post.coverImage ? { url: post.coverImage, alt: post.title } : null;
  return image ? { ...meta, openGraph: { ...meta.openGraph, images: [image] }, twitter: { ...meta.twitter, images: [image] } } : meta;
}

// The bottom of every post is one card to the blog hub, not a long list of posts (Neil 2026-12-24).
const HUB = { href: "/blog", title: "More guest-play guides", text: "Tips for guest playing, tournaments, showcases and clubs.", cta: "Browse the blog" };

const PUBLISHER = { name: "MyGuestPlayers", url: MGP_ORIGIN, logo: MGP_LOGO };

// Every MyGuestPlayers post (Markdown launch articles and DB "Guest Play" posts) renders through the
// shared magazine template (Neil 2026-12-21), inside the MyGuestPlayers header and footer.
export default async function MgpBlogPostPage({ params }: Props) {
  const { slug } = await params;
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
          author={mdAuthor(a)}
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
          recs={[]}
          hub={HUB}
          action={mgpAction(audience)}
          gear={false}
          topicText={`${a.title} ${a.category} ${toc}`}
        />
      </MgpPage>
    );
  }

  const post = await getBlogPostBySlug(slug).catch(() => null);
  if (!post) notFound();
  if (post.category !== MGP_BLOG_CATEGORY) {
    return <MgpPage bare><div className="snm-site">{await SnmBlogDetailPage({ params })}</div></MgpPage>;
  }
  const guideOf = ecnlProfileForGuide(slug);
  const guideArt = guideOf ? ecnlClubArt(guideOf.side, guideOf.club) : null;
  // ECNL club guides use the club's header art even before the DB cover is switched over.
  // College soccer posts: Neil's titled art, even if the DB cover is still the stock photo.
  const collegeArt = collegeHeader(slug);
  // Youth soccer camps / pyramid / college club soccer pillars: Neil's titled 1600x900 header art.
  const campArt = slug === CAMP_PILLAR ? CAMP_ART.hero : pyramidHero(slug) ?? clubSoccerHero(slug);
  // Independent MLS NEXT guides use Neil's header art the same way.
  const indepHeader = indepMode(slug) === "guide" ? indepArt(slug)?.header ?? null : null;
  const hero = guideArt ? guideArt.header : indepHeader ? indepHeader : campArt ? campArt : collegeArt ?? (post.coverImage?.startsWith("http") ? post.coverImage : null);
  const academy = mlsAcademyMode(slug);
  const ecnl = ecnlPillar(slug);
  const world = worldAcademyMode(slug);
  const canada = slug === CANADA_PILLAR_SLUG;
  const hbcu = slug === HBCU_PILLAR_SLUG;
  const npl = isNplPillar(slug);
  const ga = isGaPillar(slug);
  const indep = indepMode(slug);
  const indepClub = indep === "guide" ? indepForGuide(slug) : null;
  // The pillar's stadium hero / the guide's club header / the college titled art replace the content's own top image.
  const stripped = academy === "pillar" || ecnl || guideOf || world === "pillar" || world === "ranking" || slug === TOURNAMENT_PILLAR || ga || indep || collegeArt || campArt || npl || hbcu || canada ? (post.content || "").replace(/^\s*<p>\s*<img\b[^>]*>\s*<\/p>/i, "") : post.content;
  // ECNL pillars: every club row links to its profile page (render-time, DB row unchanged).
  // Independent MLS NEXT posts: club crests (or initials) in front of the club names in the tables.
  const content = ecnl && stripped ? linkEcnlPillarRows(stripped, ecnl) : ga && stripped ? linkGaPillarRows(stripped) : indep && stripped ? addIndepCrests(stripped) : hbcu && stripped ? addHbcuCrests(stripped) : canada && stripped ? addCanadaCrests(stripped) : npl && stripped ? addMissingNplRows(stripped, (lg) => nplLeague(lg)?.short ?? "") : stripped;
  const ecnlClub = guideOf && hero
    ? {
        side: guideOf.side,
        name: guideOf.club.n,
        line: [`#${guideOf.club.r} ${ECNL_LABEL[guideOf.side]}`, ecnlPlace(guideOf.club)].filter(Boolean).join(" · "),
        profileHref: ecnlProfilePath(guideOf.side, guideOf.club.slug),
      }
    : null;
  const prepared = prepareArticleHtml(content || `<p>${post.excerpt ?? ""}</p>`, { title: post.title, heroImage: hero, fallbackLead: post.excerpt });
  const audience = mgpAudience(post.title, "");
  const toc = prepared.toc.map((t) => t.label).join(" ");
  // "Find my best fit" wizard on every reference guide (Neil 2026-12-24): popup + a "Before we dive in"
  // card before section 01.
  const fit = bestFitForSlug(slug);
  if (fit) prepared.body = withBestFitCard(prepared.body, fit.guide, fit.g, slug);
  return (
    <MgpPage bare>
      {fit && <BestFit guide={fit.guide} defaultG={fit.g} from={`/blog/${slug}`} />}
      <BlogArticle
        site="mgp"
        title={post.title}
        category="Guest Play"
        author={MGP_AUTHOR}
        datePublished={isoDate(post.date)}
        readTime={post.readTime}
        hero={hero ? { src: hero, ldSrc: hero.startsWith("/") ? `${MGP_ORIGIN}${hero}` : hero, alt: post.title, ...(guideArt || indepHeader || campArt ? { width: 1600, height: 900 } : collegeArt ? { width: 1200, height: 630 } : {}) } : null}
        banner={headerBanner(MGP_HEADERS, slug, MGP_ORIGIN)}
        prepared={prepared}
        description={post.excerpt}
        canonical={url}
        blogHref="/blog"
        breadcrumbs={crumbs(post.title)}
        publisher={PUBLISHER}
        recs={[]}
          hub={HUB}
        action={mgpAction(audience)}
        gear={false}
        topicText={`${post.title} guest play ${toc}`}
        academy={academy ? { mode: academy, slug } : null}
        ecnl={ecnl}
        ecnlClub={ecnlClub}
        world={world ? { mode: world, slug } : null}
        canada={canada}
        hbcu={hbcu}
        npl={npl}
        ga={ga}
        indep={indep === "pillar" ? { mode: "pillar", slug: INDEP_PILLAR_SLUG } : indepClub ? { mode: "guide", slug: indepClub.slug, profileHref: indepProfilePath(indepClub.slug), name: indepClub.n } : null}
      />
    </MgpPage>
  );
}
