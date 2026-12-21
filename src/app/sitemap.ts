import type { MetadataRoute } from "next";
import { getAstArticles } from "@/lib/ast-articles";
import {
  getClubSlugs, getTeamSlugs, getTrainerSlugs, getConsultantSlugs,
  getRecruiterSlugs, getCampSlugs, getTryoutSlugs, getSpecialEventSlugs,
  getGuestSlugs, getPlayerProfileSlugs, getPodcastSlugs, getYoutubeChannelSlugs,
  getFacebookGroupSlugs, getInstagramPageSlugs, getTikTokPageSlugs, getTripSlugs,
  getTournamentSlugs, getFutsalTeamSlugs, getScrimmageSlugs, getBlogPostSlugs,
  getServiceSlugs, getSoccerBookSlugs, getPhotoVideoServiceSlugs,
  getTrainingAppSlugs, getBlogSlugs, getEbookSlugs, getGiveawaySlugs,
  getSlugUpdatedAt, getMgpBlogSlugs,
} from "@/lib/db";
import { AGES, GENDERS, loadNational } from "@/lib/usys-rankings";

const BASE = "https://www.soccer-near-me.com";

async function slugs(fn: () => Promise<string[]>): Promise<string[]> {
  try { return await fn(); } catch { return []; }
}

// Real lastmod per listing (each record's updated_at). Pages with no known date get no lastmod
// rather than a fake "now".
function listing(path: string, s: string[], dates: Record<string, string> = {}): MetadataRoute.Sitemap {
  return s.map((slug) => ({
    url: `${BASE}/${path}/${slug}`,
    ...(dates[slug] ? { lastModified: dates[slug] } : {}),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));
}

const STATIC_PAGES: MetadataRoute.Sitemap = [
  { url: BASE, changeFrequency: "daily", priority: 1.0 },
  ...[
    "clubs", "teams", "futsal", "camps", "special-events", "scrimmages",
    "tryouts", "international-trips",
    "tournaments", "trainers", "consultants", "college-recruiting", "training-apps",
    "books-and-authors", "photo-video-services", "services", "rankings",
    "blog", "articles", "blogs", "podcasts", "youtube-channels", "facebook-groups",
    "instagram-pages", "tiktok-pages", "forum", "fundraiser", "club-reviews",
    "ebooks", "giveaways", "shop", "why-list", "contact", "privacy", "terms", "faq", "free", "site-map",
  ].map((path) => ({
    url: `${BASE}/${path}`,
    changeFrequency: "weekly" as const,
    priority: 0.5,
  })),
];

// National rankings: one page per gender/age, plus a page for every ranked team.
async function rankingsPages(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [];
  for (const gender of GENDERS) {
    for (const age of AGES) {
      pages.push({
        url: `${BASE}/rankings/national/${gender}/${age}`,
        changeFrequency: "weekly",
        priority: 0.7,
      });
      try {
        for (const t of await loadNational(gender, age)) {
          pages.push({
            url: `${BASE}/rankings/teams/${t.id}`,
            changeFrequency: "weekly",
            priority: 0.6,
          });
        }
      } catch {}
    }
  }
  return pages;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [
    clubSlugs, teamSlugs, trainerSlugs, consultantSlugs,
    recruiterSlugs, campSlugs, tryoutSlugs, specialEventSlugs,
    guestSlugs, playerSlugs, podcastSlugs, youtubeSlugs,
    facebookSlugs, instagramSlugs, tiktokSlugs, tripSlugs,
    tournamentSlugs, futsalSlugs, scrimmageSlugs, blogPostSlugs,
    serviceSlugs, bookSlugs, photoVideoSlugs,
    trainingAppSlugs, blogSlugs, ebookSlugs, giveawaySlugs,
  ] = await Promise.all([
    slugs(getClubSlugs), slugs(getTeamSlugs), slugs(getTrainerSlugs), slugs(getConsultantSlugs),
    slugs(getRecruiterSlugs), slugs(getCampSlugs), slugs(getTryoutSlugs), slugs(getSpecialEventSlugs),
    slugs(getGuestSlugs), slugs(getPlayerProfileSlugs), slugs(getPodcastSlugs), slugs(getYoutubeChannelSlugs),
    slugs(getFacebookGroupSlugs), slugs(getInstagramPageSlugs), slugs(getTikTokPageSlugs), slugs(getTripSlugs),
    slugs(getTournamentSlugs), slugs(getFutsalTeamSlugs), slugs(getScrimmageSlugs), slugs(getBlogPostSlugs),
    slugs(getServiceSlugs), slugs(getSoccerBookSlugs), slugs(getPhotoVideoServiceSlugs),
    slugs(getTrainingAppSlugs), slugs(getBlogSlugs), slugs(getEbookSlugs), slugs(getGiveawaySlugs),
  ]);
  // Guest Play posts 308 to myguestplayers.com/blog, so they belong in that sitemap, not this one.
  const mgpBlog = new Set(await slugs(getMgpBlogSlugs));
  const rankings = await rankingsPages();
  const tables = ["clubs", "teams", "trainers", "consultants", "recruiters", "camps", "tryouts",
    "special_events", "guest_opportunities", "player_profiles", "podcasts", "youtube_channels",
    "facebook_groups", "instagram_pages", "tiktok_pages", "international_trips", "tournaments",
    "futsal_teams", "scrimmages", "blog_posts", "services", "books", "photo_video_services",
    "training_apps", "blogs", "marketplace"] as const;
  const dateMaps = await Promise.all(tables.map((t) => getSlugUpdatedAt(t)));
  const d = Object.fromEntries(tables.map((t, i) => [t, dateMaps[i]])) as Record<(typeof tables)[number], Record<string, string>>;

  return [
    ...STATIC_PAGES,
    ...listing("clubs", clubSlugs, d.clubs),
    ...listing("teams", teamSlugs, d.teams),
    ...listing("trainers", trainerSlugs, d.trainers),
    ...listing("consultants", consultantSlugs, d.consultants),
    ...listing("college-recruiting", recruiterSlugs, d.recruiters),
    ...listing("camps", campSlugs, d.camps),
    ...listing("tryouts", tryoutSlugs, d.tryouts),
    ...listing("special-events", specialEventSlugs, d.special_events),
    ...listing("guest-play", guestSlugs, d.guest_opportunities),
    ...listing("players", playerSlugs, d.player_profiles),
    ...listing("podcasts", podcastSlugs, d.podcasts),
    ...listing("youtube-channels", youtubeSlugs, d.youtube_channels),
    ...listing("facebook-groups", facebookSlugs, d.facebook_groups),
    ...listing("instagram-pages", instagramSlugs, d.instagram_pages),
    ...listing("tiktok-pages", tiktokSlugs, d.tiktok_pages),
    ...listing("international-trips", tripSlugs, d.international_trips),
    ...listing("tournaments", tournamentSlugs, d.tournaments),
    ...listing("futsal", futsalSlugs, d.futsal_teams),
    ...listing("scrimmages", scrimmageSlugs, d.scrimmages),
    ...listing("blog", blogPostSlugs.filter((s) => !mgpBlog.has(s)), d.blog_posts),
    ...listing("services", serviceSlugs, d.services),
    ...listing("books-and-authors", bookSlugs, d.books),
    ...listing("photo-video-services", photoVideoSlugs, d.photo_video_services),
    ...listing("training-apps", trainingAppSlugs, d.training_apps),
    ...listing("blogs", blogSlugs, d.blogs),
    ...listing("ebooks", ebookSlugs, d.marketplace),
    ...listing("giveaways", giveawaySlugs, d.marketplace),
    ...rankings,
    // Short versions of anytime-soccer.com articles (Neil 2026-12-20)
    ...(await getAstArticles()).map((a) => ({ url: `${BASE}/articles/${a.slug}`, lastModified: a.date.slice(0, 10), changeFrequency: "monthly" as const, priority: 0.4 })),
  ];
}
