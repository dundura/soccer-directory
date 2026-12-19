import { Suspense } from "react";
import { getTeamBySlug, getTeamSlugs, getClubById, getListingOwner, getSimilarTeams, getOpenGuestPostsForTeam } from "@/lib/db";
import { AnytimeInlineCTA } from "@/components/ui";
import { ProfileShell, SectionHead, externalUrl } from "@/components/snm/profile";
import { InternalLinkBlock } from "@/components/internal-link-block";
import { ManageListingButton, EditSectionLink } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { VideoEmbed, ShareButtons } from "@/components/profile-ui";
import { ReviewSection } from "@/components/review-section";
import { HeroImage } from "@/components/hero-image";
import { AnnouncementSection } from "@/components/announcement-section";
import { FeaturedArticles } from "@/components/featured-articles";
import { PhotoGrid } from "@/components/photo-grid";
import { ClickableImage } from "@/components/clickable-image";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SponsorsSection } from "@/components/sponsors-section";
import { ListingEventsSection, ListingEventsSidebar } from "@/components/listing-events-section";

export const revalidate = 3600;

function normalizeUrl(url?: string) { return url ? (url.startsWith("http") ? url : `https://${url}`) : undefined; }
const DEFAULT_SIDEBAR_PHOTO = "https://media.anytime-soccer.com/wp-content/uploads/2026/01/idf.webp";
const DEFAULT_HERO_PHOTO = "https://media.anytime-soccer.com/wp-content/uploads/2026/02/news_soccer08_16-9-ratio.webp";
const DEFAULT_PHOTOS = [
  "https://media.anytime-soccer.com/wp-content/uploads/2026/02/ecln_boys.jpg",
  "https://media.anytime-soccer.com/wp-content/uploads/2026/02/ecnl_girls.jpg",
];
const DEFAULT_LOGO = "https://media.anytime-soccer.com/wp-content/uploads/2026/02/ast_logo_shield_only_blue.png";
const DEFAULT_VIDEO = "https://youtu.be/JqombeGBALU";

const ALL_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const EVENT_TYPE_COLORS: Record<string, string> = {
  Tryout: "bg-red-100 text-red-700",
  Tournament: "bg-blue-100 text-blue-700",
  Showcase: "bg-purple-100 text-purple-700",
  "Training Session": "bg-green-100 text-green-700",
  Training: "bg-green-100 text-green-700",
};

function parseEventDate(dateStr: string) {
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    return { month: d.toLocaleDateString("en-US", { month: "short" }), day: String(d.getDate()) };
  }
  const m = dateStr.match(/([A-Za-z]+)\s+(\d+)/);
  if (m) return { month: m[1].slice(0, 3), day: m[2] };
  return { month: "", day: dateStr };
}

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    const slugs = await getTeamSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const team = await getTeamBySlug(slug);
  if (!team) return {};
  const { ogMeta } = await import("@/lib/og");
const plainDescription = team.description
    ? team.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
    : `${team.level} team for ${team.ageGroup} ${team.gender} in ${team.city}, ${team.state}`;
    return ogMeta(
    `${team.name} | Youth Soccer Team in ${team.city}, ${team.state}`,
    plainDescription,
    team.imageUrl || team.teamPhoto || team.logo,
    `/teams/${slug}`,
  );
}

export default async function TeamDetailPage({ params }: Props) {
  const { slug } = await params;

  let team;
  try {
    team = await getTeamBySlug(slug);
  } catch {
    throw new Error("Failed to load team details. Please try again later.");
  }
  if (!team) notFound();
  const guestSpots = await getOpenGuestPostsForTeam(team.id).catch(() => []);

  let club: import("@/lib/types").Club | null = null, ownerId: string | null = null, similarTeams: import("@/lib/types").Team[] = [];
  try {
    [club, ownerId, similarTeams] = await Promise.all([
      team.clubId ? getClubById(team.clubId) : Promise.resolve(null),
      getListingOwner("team", slug),
      getSimilarTeams(slug, team.state, team.ageGroup),
    ]);
  } catch {
    club = null;
    ownerId = null;
    similarTeams = [];
  }

  const pageUrl = `https://www.soccer-near-me.com/teams/${slug}`;
  const imgPos = team.imagePosition ?? 50;
  const heroPos = team.heroImagePosition ?? 50;
  const heroPhoto = team.imageUrl || team.teamPhoto || DEFAULT_HERO_PHOTO;
  const teamPhotos = team.photos && team.photos.length > 0 ? team.photos : []; // redesign: no stock placeholder photos
  const logo = team.logo || DEFAULT_LOGO;
  // undefined/null = never set → show default; "" = user cleared → no video
  const videoUrl = team.videoUrl || null; // redesign: no default video on teams without one
  const practiceSet = new Set(
    (team.practiceSchedule || []).map((d) => d.trim().slice(0, 3).toLowerCase())
  );

  return (
    <>
      <ProfileShell
        crumbs={[["Teams", "/teams"], [team.state, `/teams?state=${encodeURIComponent(team.state)}`], [team.name]]}
        tools={<ManageListingButton ownerId={ownerId} listingType="team" listingId={team.id} />}
        save={{ href: `/teams/${slug}`, name: team.name, kind: "Team", place: `${team.city}, ${team.state}`, image: team.logo || team.teamPhoto || team.imageUrl }}
        shareUrl={pageUrl}
        art={team.imageUrl || team.teamPhoto}
        artPosition={heroPos}
        logo={team.logo}
        eyebrow={[team.ageGroup, team.gender, "team"].filter(Boolean).join(" ")}
        title={<InlineEditField ownerId={ownerId} listingType="team" listingId={team.id} field="name" value={team.name} tag="h1" />}
        tagline={team.tagline ? <InlineEditField ownerId={ownerId} listingType="team" listingId={team.id} field="tagline" value={team.tagline} tag="p" /> : undefined}
        where={[club ? club.name : team.clubName, [team.city, team.state].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}
        badges={[
          ...(team.lookingForPlayers ? [{ label: "Recruiting players", tone: "green" as const }] : []),
          ...(team.scholarshipsAvailable === "Yes" ? [{ label: "Scholarships available", tone: "green" as const }] : []),
          ...(team.guestPlayersWelcomed === "Yes" ? [{ label: "Guest players welcomed" }] : []),
        ]}
        facts={[
          { label: "Age group", value: team.ageGroup },
          { label: "Gender", value: team.gender },
          { label: "Level", value: team.level },
          { label: "League", value: team.season },
          { label: "Coach", value: team.coach },
          { label: "Club", value: club ? club.name : team.clubName, href: club ? `/clubs/${club.slug}` : undefined },
          { label: "Practices", value: team.practiceSchedule && team.practiceSchedule.length > 0 ? team.practiceSchedule.join(", ") : undefined },
          { label: "Tryouts", value: team.events && team.events.some((e) => e.type === "Tryout") ? team.events.filter((e) => e.type === "Tryout").map((e) => e.date).join(" & ") : undefined },
        ]}
        actions={
          <>
            <a className="sn-btn" href={`/contact/team/${slug}`}>{team.lookingForPlayers ? "Ask about tryouts" : "Contact the coach"}</a>
            {club && <a className="sn-btn sn-secondary" href={`/clubs/${club.slug}`}>View club</a>}
            {club?.website && <a className="sn-btn sn-secondary" href={externalUrl(club.website)} target="_blank" rel="noopener noreferrer">Visit website ↗</a>}
          </>
        }
        side={
          <>
            <div className="sn-actionbox">
              <h2>Ask about a practice</h2>
              <p>Ask the coach whether your player can join a practice before signing up.</p>
              <a className="sn-btn" href={`/contact/team/${slug}`}>Contact the coach</a>
              {team.phone && <p className="mt-4 mb-0"><span className="text-muted">Phone</span><br /><strong className="text-primary">{team.phone}</strong></p>}
              {team.address && <p className="mt-3 mb-0"><span className="text-muted">Location</span><br /><strong className="text-primary">{team.address}</strong></p>}
              {team.socialMedia && (team.socialMedia.facebook || team.socialMedia.instagram) && (
                <div className="flex gap-4 mt-4 pt-4 border-t border-[var(--sn-line)] font-bold">
                  {team.socialMedia.instagram && <a href={team.socialMedia.instagram} target="_blank" rel="noopener noreferrer">Instagram ↗</a>}
                  {team.socialMedia.facebook && <a href={team.socialMedia.facebook} target="_blank" rel="noopener noreferrer">Facebook ↗</a>}
                </div>
              )}
            </div>
            {team.fundraiserSlug && (
              <a href={`/fundraiser/${team.fundraiserSlug}`} className="sn-sidecard block hover:bg-[var(--sn-ice)]">
                <h3>Support us: donate</h3>
                <p className="text-muted text-sm">Help {team.name} reach their goals.</p>
              </a>
            )}
            {team.annualTournaments && team.annualTournaments.length > 0 && (
              <div className="sn-sidecard">
                <h3>Annual tournaments</h3>
                <ul className="space-y-1.5 text-muted">
                  {team.annualTournaments.map((t, i) => <li key={i}>{t}</li>)}
                </ul>
              </div>
            )}
            <ListingPostsSidebar listingType="team" listingId={String(team.id)} slug={slug} ownerId={ownerId} />
            <ListingEventsSidebar listingType="team" listingId={String(team.id)} listingSlug={slug} ownerId={ownerId} />
          </>
        }
      >
        {/* Guest spots from MyGuestPlayers (one team, two sites; Neil 2026-12-17) */}
        {guestSpots.length > 0 && (
          <section className="sn-actionbox">
            <h2>Looking for guest players</h2>
            <ul className="divide-y divide-[var(--sn-line)]">
              {guestSpots.map((g) => (
                <li key={g.id}>
                  <a href={`https://myguestplayers.com/guest-play/posts/${g.slug}`} className="group flex items-center justify-between gap-3 py-3">
                    <span className="min-w-0">
                      <span className="block font-bold text-primary group-hover:text-accent">{g.eventName || g.title}</span>
                      <span className="block text-sm text-muted">{[g.eventDates, g.ageGroup, g.position].filter(Boolean).join(" · ")}</span>
                    </span>
                    <span className="sn-btn shrink-0 !min-h-0 !py-2 !px-3 text-sm">Request to play ›</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {team.description && (
          <section>
            <SectionHead title={`About ${team.name}`} edit={<EditSectionLink ownerId={ownerId} listingType="team" listingId={team.id} />} />
            <InlineEditField ownerId={ownerId} listingType="team" listingId={team.id} field="description" value={team.description} tag="div" className="sn-profiletext whitespace-pre-line [&>p]:mb-3 [&>p:last-child]:mb-0" multiline />
          </section>
        )}

        {(team.announcementHeading || team.announcementText || team.announcementImage || team.announcementHeading2 || team.announcementText2 || team.announcementImage2 || team.announcementHeading3 || team.announcementText3 || team.announcementImage3) && (
          <div className="space-y-4">
            {(team.announcementHeading || team.announcementText || team.announcementImage) && <AnnouncementSection heading={team.announcementHeading} text={team.announcementText} image={team.announcementImage} ctaUrl={normalizeUrl(team.announcementCtaUrl || club?.website)} ctaLabel={team.announcementCta || "Learn More →"} />}
                          {(team.announcementHeading2 || team.announcementText2 || team.announcementImage2) && <AnnouncementSection heading={team.announcementHeading2} text={team.announcementText2} image={team.announcementImage2} ctaUrl={normalizeUrl(team.announcementCtaUrl2 || club?.website)} ctaLabel={team.announcementCta2 || "Learn More →"} />}
                          {(team.announcementHeading3 || team.announcementText3 || team.announcementImage3) && <AnnouncementSection heading={team.announcementHeading3} text={team.announcementText3} image={team.announcementImage3} ctaUrl={normalizeUrl(team.announcementCtaUrl3 || club?.website)} ctaLabel={team.announcementCta3 || "Learn More →"} />}
          </div>
        )}

        <section>
          <SectionHead title="Practice schedule" edit={<EditSectionLink ownerId={ownerId} listingType="team" listingId={team.id} />} />
          <div className="sn-days">
            {ALL_DAYS.map((day) => <span key={day} className={practiceSet.has(day.toLowerCase()) ? "sn-on" : ""}>{day}</span>)}
          </div>
          <p className="sn-where mt-3">{team.address || `${team.city}, ${team.state}`}</p>
          {practiceSet.size === 0 && <p className="text-muted text-sm mt-2">Practice days aren’t listed yet. Ask the coach for the current schedule.</p>}
        </section>

        <section>
          <SectionHead title="Upcoming events" edit={<EditSectionLink ownerId={ownerId} listingType="team" listingId={team.id} />} />
          {team.events && team.events.length > 0 ? (
            <div>
              {team.events.map((ev, i) => {
                const { month, day } = parseEventDate(ev.date);
                return (
                  <div key={i} className="flex gap-4 py-3.5 border-t border-[var(--sn-line)] items-center">
                    <div className="bg-primary text-white rounded-xl py-2 px-3 text-center min-w-[52px] shrink-0">
                      <div className="text-[10px] font-bold uppercase tracking-wide opacity-80">{month}</div>
                      <div className="text-[22px] font-extrabold leading-tight">{day}</div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-primary">{ev.name}</h3>
                      <p className="text-sm text-muted">{ev.location || ""}</p>
                    </div>
                    {ev.type && <span className="sn-badge">{ev.type}</span>}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-muted">No upcoming events posted. Confirm dates with the coach.</p>
          )}
        </section>

        <ListingEventsSection listingType="team" listingId={team.id} listingSlug={slug} ownerId={ownerId} />

        {(teamPhotos.length > 0 || videoUrl) && (
          <section>
            <SectionHead title="Photos & video" edit={<EditSectionLink ownerId={ownerId} listingType="team" listingId={team.id} />} />
            {teamPhotos.length > 0 && (
              <div className={`grid grid-cols-2 gap-2 ${videoUrl ? "mb-3" : ""}`}>
                <PhotoGrid photos={teamPhotos} alt={`${team.name}${team.city ? ` ${team.city}` : ""} youth soccer, photo`} />
              </div>
            )}
            {videoUrl && <VideoEmbed url={videoUrl} />}
          </section>
        )}

        {team.mediaLinks && team.mediaLinks.length > 0 && (
          <section>
            <SectionHead title="Media" edit={<EditSectionLink ownerId={ownerId} listingType="team" listingId={team.id} />} />
            <div className="space-y-2">
              {team.mediaLinks.map((link, i) => (
                <a key={i} href={link.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 font-bold hover:text-[#c72532]">
                  <span className="truncate">{link.title || link.url}</span> ↗
                </a>
              ))}
            </div>
          </section>
        )}

        <Suspense fallback={<div className="h-24 bg-[var(--sn-ice)] rounded-2xl animate-pulse" />}>
          <ReviewSection listingType="team" listingId={team.id} />
        </Suspense>

        {similarTeams.length > 0 && (
          <section>
            <SectionHead title="Similar teams" />
            <div className="sn-minicards">
              {similarTeams.map((t) => (
                <a key={t.id} href={`/teams/${t.slug}`}>
                  <h3>{t.name}</h3>
                  <p>{[t.level, t.gender, `${t.city}, ${t.state}`].filter(Boolean).join(" · ")}</p>
                </a>
              ))}
            </div>
          </section>
        )}

        {team.sponsors && team.sponsors.length > 0 && <SponsorsSection sponsors={team.sponsors} />}

        <FeaturedArticles />
        <InternalLinkBlock type="team" />
        <AnytimeInlineCTA />
      </ProfileShell>
    </>
  );
}
