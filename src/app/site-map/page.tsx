import { pageMeta } from "@/lib/og";
import {
  getClubSlugs, getTeamSlugs, getTrainerSlugs, getConsultantSlugs,
  getRecruiterSlugs, getCampSlugs, getTryoutSlugs, getSpecialEventSlugs,
  getPodcastSlugs, getYoutubeChannelSlugs, getFacebookGroupSlugs, getInstagramPageSlugs,
  getTikTokPageSlugs, getTripSlugs, getTournamentSlugs, getFutsalTeamSlugs, getScrimmageSlugs,
  getBlogPostSlugs, getMgpBlogSlugs, getServiceSlugs, getSoccerBookSlugs, getPhotoVideoServiceSlugs,
  getTrainingAppSlugs, getBlogSlugs, getEbookSlugs, getGiveawaySlugs,
} from "@/lib/db";

// HTML site map: one plain link to every listing, so no listing is an orphan page
// (several directory pages build their lists in the browser). Linked from the footer.
export const revalidate = 86400;

export const metadata = pageMeta(
  "/site-map",
  "Site Map | Soccer Near Me",
  "Every club, team, camp, tryout, trainer, tournament and resource listed on Soccer Near Me, on one page.",
);

const SECTIONS: [label: string, path: string, slugs: () => Promise<string[]>][] = [
  ["Clubs", "clubs", getClubSlugs],
  ["Teams", "teams", getTeamSlugs],
  ["Tryouts", "tryouts", getTryoutSlugs],
  ["Futsal", "futsal", getFutsalTeamSlugs],
  ["Scrimmages", "scrimmages", getScrimmageSlugs],
  ["Camps", "camps", getCampSlugs],
  ["Tournaments", "tournaments", getTournamentSlugs],
  ["Special events", "special-events", getSpecialEventSlugs],
  ["Soccer trips", "international-trips", getTripSlugs],
  ["Trainers", "trainers", getTrainerSlugs],
  ["Consultants", "consultants", getConsultantSlugs],
  ["College recruiting", "college-recruiting", getRecruiterSlugs],
  ["Photo & video", "photo-video-services", getPhotoVideoServiceSlugs],
  ["Services", "services", getServiceSlugs],
  ["Training apps", "training-apps", getTrainingAppSlugs],
  ["Books & authors", "books-and-authors", getSoccerBookSlugs],
  ["Ebooks", "ebooks", getEbookSlugs],
  ["Giveaways", "giveaways", getGiveawaySlugs],
  ["Articles", "blog", getBlogPostSlugs],
  ["Podcasts", "podcasts", getPodcastSlugs],
  ["Soccer blogs", "blogs", getBlogSlugs],
  ["YouTube channels", "youtube-channels", getYoutubeChannelSlugs],
  ["Facebook groups", "facebook-groups", getFacebookGroupSlugs],
  ["Instagram pages", "instagram-pages", getInstagramPageSlugs],
  ["TikTok pages", "tiktok-pages", getTikTokPageSlugs],
];

/** "fc-bayern-soccer-camp-miami-fl" -> "Fc Bayern Soccer Camp Miami Fl" */
function label(slug: string) {
  return slug.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

async function safe(fn: () => Promise<string[]>) {
  try { return await fn(); } catch { return []; }
}

export default async function SiteMapPage() {
  const mgpBlog = new Set(await safe(getMgpBlogSlugs)); // these redirect to myguestplayers.com
  const lists = await Promise.all(SECTIONS.map(([, , fn]) => safe(fn)));
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl md:text-4xl font-bold text-primary">Site map</h1>
      <p className="mt-2 text-muted">Every listing on Soccer Near Me. Also see <a className="text-accent hover:underline" href="/articles">all articles</a> and <a className="text-accent hover:underline" href="/rankings">national rankings</a>.</p>
      {SECTIONS.map(([title, path], i) => {
        const slugs = lists[i].filter((s) => !(path === "blog" && mgpBlog.has(s))).sort();
        if (!slugs.length) return null;
        return (
          <section key={path} className="mt-8">
            <h2 className="text-xl font-bold text-primary"><a href={`/${path}`} className="hover:underline">{title}</a></h2>
            <ul className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {slugs.map((s) => <li key={s}><a href={`/${path}/${s}`} className="hover:underline">{label(s)}</a></li>)}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
