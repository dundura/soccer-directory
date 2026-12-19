import { Suspense } from "react";
import { getClubBySlug, getClubSlugs, getTeamsByClubId, getListingOwner } from "@/lib/db";
import { AnytimeInlineCTA } from "@/components/ui";
import { ProfileShell, SectionHead, externalUrl } from "@/components/snm/profile";
import { InternalLinkBlock } from "@/components/internal-link-block";
import { ManageListingButton, EditSectionLink } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { VideoEmbed, ShareButtons } from "@/components/profile-ui";
import { ReviewSection } from "@/components/review-section";
import { HeroImage } from "@/components/hero-image";
import { AnnouncementSection } from "@/components/announcement-section";
import { SponsorsSection } from "@/components/sponsors-section";
import { FeaturedArticles } from "@/components/featured-articles";
import { PhotoGrid } from "@/components/photo-grid";
import { ClickableImage } from "@/components/clickable-image";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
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

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    const slugs = await getClubSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const club = await getClubBySlug(slug);
  if (!club) return {};
  const { ogMeta } = await import("@/lib/og");
const plainDescription = club.description
    ? club.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
    : `Youth soccer club in ${club.city}, ${club.state}`;
    return ogMeta(
    `${club.name} | Youth Soccer Club in ${club.city}, ${club.state}`,
    plainDescription,
    club.imageUrl || club.teamPhoto || club.logo,
    `/clubs/${slug}`,
  );
}

export default async function ClubDetailPage({ params }: Props) {
  const { slug } = await params;

  let club;
  try {
    club = await getClubBySlug(slug);
  } catch {
    throw new Error("Failed to load club details. Please try again later.");
  }
  if (!club) notFound();

  let clubTeams: import("@/lib/types").Team[] = [], ownerId: string | null = null;
  try {
    [clubTeams, ownerId] = await Promise.all([
      getTeamsByClubId(club.id),
      getListingOwner("club", slug),
    ]);
  } catch {
    clubTeams = [];
    ownerId = null;
  }

  const pageUrl = `https://www.soccer-near-me.com/clubs/${slug}`;
  const imgPos = club.imagePosition ?? 50;
  const heroPos = club.heroImagePosition ?? 50;
  const heroPhoto = club.imageUrl || club.teamPhoto || DEFAULT_HERO_PHOTO;
  const clubPhotos = club.photos && club.photos.length > 0 ? club.photos : []; // redesign: no stock placeholder photos
  const logo = club.logo || DEFAULT_LOGO;
  const videoUrl = club.videoUrl || null; // redesign: no default video on clubs without one
  const practiceSet = new Set(
    (club.practiceSchedule || []).map((d) => d.trim().slice(0, 3).toLowerCase())
  );

  const ytIdClub = videoUrl ? (videoUrl.match(/(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([^?&\s]+)/) || [])[1] : null;

  return (
    <>
      {ytIdClub && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "VideoObject",
            "name": `${club.name} | Youth Soccer Club`,
            "description": `Watch videos from ${club.name}, a youth soccer club in ${club.city}, ${club.state}.`,
            "thumbnailUrl": `https://img.youtube.com/vi/${ytIdClub}/maxresdefault.jpg`,
            "embedUrl": `https://www.youtube.com/embed/${ytIdClub}`,
            "uploadDate": "2024-01-01",
          }) }}
        />
      )}
      <ProfileShell
        crumbs={[["Clubs", "/clubs"], [club.state, `/clubs?state=${encodeURIComponent(club.state)}`], [club.name]]}
        tools={<ManageListingButton ownerId={ownerId} listingType="club" listingId={club.id} />}
        save={{ href: `/clubs/${slug}`, name: club.name, kind: "Club", place: `${club.city}, ${club.state}`, image: club.logo || club.teamPhoto || club.imageUrl }}
        shareUrl={pageUrl}
        art={club.imageUrl || club.teamPhoto}
        artPosition={heroPos}
        logo={club.logo}
        eyebrow={`Youth soccer club · ${club.state}`}
        title={<InlineEditField ownerId={ownerId} listingType="club" listingId={club.id} field="name" value={club.name} tag="h1" />}
        tagline={club.tagline ? <InlineEditField ownerId={ownerId} listingType="club" listingId={club.id} field="tagline" value={club.tagline} tag="p" /> : undefined}
        where={[club.city, club.state].filter(Boolean).join(", ")}
        badges={[
          ...(club.scholarshipsAvailable === "Yes" ? [{ label: "Scholarships available", tone: "green" as const }] : []),
          ...(club.guestPlayersWelcomed === "Yes" ? [{ label: "Guest players welcomed" }] : []),
        ]}
        facts={[
          { label: "Level", value: club.level },
          { label: "League", value: club.league, href: externalUrl(club.leagueUrl), external: true },
          { label: "Teams", value: club.teamCount ? String(club.teamCount) : undefined },
          { label: "Ages", value: club.ageGroups },
          { label: "Gender", value: club.gender },
          { label: "Practices", value: club.practiceSchedule && club.practiceSchedule.length > 0 ? `${club.practiceSchedule.length}x / week` : undefined },
        ]}
        actions={
          <>
            <a className="sn-btn" href={`/contact/club/${slug}`}>Contact the club</a>
            {club.website && <a className="sn-btn sn-secondary" href={externalUrl(club.website)} target="_blank" rel="noopener noreferrer">Visit website ↗</a>}
          </>
        }
        side={
          <>
            <div className="sn-actionbox">
              <h2>Ask about a practice</h2>
              <p>Ask which age groups have space, when they practice and what the season costs.</p>
              <a className="sn-btn" href={`/contact/club/${slug}`}>Contact {club.name}</a>
              {club.phone && <p className="mt-4 mb-0"><span className="text-muted">Phone</span><br /><strong className="text-primary">{club.phone}</strong></p>}
              {club.address && <p className="mt-3 mb-0"><span className="text-muted">Location</span><br /><strong className="text-primary">{club.address}</strong></p>}
              {club.socialMedia && (club.socialMedia.facebook || club.socialMedia.instagram) && (
                <div className="flex gap-4 mt-4 pt-4 border-t border-[var(--sn-line)] font-bold">
                  {club.socialMedia.instagram && <a href={club.socialMedia.instagram} target="_blank" rel="noopener noreferrer">Instagram ↗</a>}
                  {club.socialMedia.facebook && <a href={club.socialMedia.facebook} target="_blank" rel="noopener noreferrer">Facebook ↗</a>}
                </div>
              )}
            </div>
            {club.fundraiserSlug && (
              <a href={`/fundraiser/${club.fundraiserSlug}`} className="sn-sidecard block hover:bg-[var(--sn-ice)]">
                <h3>Support us: donate</h3>
                <p className="text-muted text-sm">Help {club.name} reach their goals.</p>
              </a>
            )}
            {club.blogUrl && (
              <a href={club.blogUrl} className="sn-sidecard block hover:bg-[var(--sn-ice)]">
                <span className="sn-tag">Featured article</span>
                <h3 className="mb-0">Read about {club.name} →</h3>
              </a>
            )}
            <ListingPostsSidebar listingType="club" listingId={String(club.id)} slug={slug} ownerId={ownerId} />
            <ListingEventsSidebar listingType="club" listingId={String(club.id)} listingSlug={slug} ownerId={ownerId} />
          </>
        }
      >
        {club.description && (
          <section>
            <SectionHead title={`About ${club.name}`} edit={<EditSectionLink ownerId={ownerId} listingType="club" listingId={club.id} />} />
            <InlineEditField ownerId={ownerId} listingType="club" listingId={club.id} field="description" value={club.description} tag="div" className="sn-profiletext whitespace-pre-line [&>p]:mb-3 [&>p:last-child]:mb-0" multiline />
          </section>
        )}

        <section>
          <SectionHead title="Practice schedule" edit={<EditSectionLink ownerId={ownerId} listingType="club" listingId={club.id} />} />
          <div className="sn-days">
            {ALL_DAYS.map((day) => (
              <span key={day} className={practiceSet.has(day.toLowerCase()) ? "sn-on" : ""}>{day}</span>
            ))}
          </div>
          <p className="sn-where mt-3">{club.address || `${club.city}, ${club.state}`}</p>
          {practiceSet.size === 0 && <p className="text-muted text-sm mt-2">Practice days aren’t listed yet. Ask the club for the current schedule.</p>}
        </section>

        {(club.announcementHeading || club.announcementText || club.announcementImage || club.announcementHeading2 || club.announcementText2 || club.announcementImage2 || club.announcementHeading3 || club.announcementText3 || club.announcementImage3) && (
          <div className="space-y-4">
            {(club.announcementHeading || club.announcementText || club.announcementImage) && <AnnouncementSection listingName={club.name} heading={club.announcementHeading} text={club.announcementText} image={club.announcementImage} ctaUrl={normalizeUrl(club.announcementCtaUrl || club.website)} ctaLabel={club.announcementCta || "Learn More →"} />}
            {(club.announcementHeading2 || club.announcementText2 || club.announcementImage2) && <AnnouncementSection listingName={club.name} heading={club.announcementHeading2} text={club.announcementText2} image={club.announcementImage2} ctaUrl={normalizeUrl(club.announcementCtaUrl2 || club.website)} ctaLabel={club.announcementCta2 || "Learn More →"} />}
            {(club.announcementHeading3 || club.announcementText3 || club.announcementImage3) && <AnnouncementSection listingName={club.name} heading={club.announcementHeading3} text={club.announcementText3} image={club.announcementImage3} ctaUrl={normalizeUrl(club.announcementCtaUrl3 || club.website)} ctaLabel={club.announcementCta3 || "Learn More →"} />}
          </div>
        )}

        <ListingEventsSection listingType="club" listingId={club.id} listingSlug={slug} ownerId={ownerId} />

        {club.openPositions && club.openPositions.length > 0 && (
          <section>
            <SectionHead title="Open positions" edit={<EditSectionLink ownerId={ownerId} listingType="club" listingId={club.id} />} />
            <div className="sn-results">
              {club.openPositions.map((pos, i) => (
                <div key={i} className="flex items-start justify-between gap-4 py-4 border-t border-[var(--sn-line)]">
                  <div className="min-w-0">
                    <h3 className="sn-h text-lg">{pos.title}</h3>
                    {pos.description && <p className="text-muted mt-1">{pos.description}</p>}
                  </div>
                  {pos.applyUrl ? (
                    <a href={externalUrl(pos.applyUrl)} target="_blank" rel="noopener noreferrer" className="sn-btn shrink-0">Apply ↗</a>
                  ) : (
                    <a href={`/contact/club/${slug}`} className="sn-btn shrink-0">Contact us</a>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {(clubPhotos.length > 0 || videoUrl) && (
          <section>
            <SectionHead title="Photos & video" edit={<EditSectionLink ownerId={ownerId} listingType="club" listingId={club.id} />} />
            {clubPhotos.length > 0 && (
              <div className={`grid grid-cols-2 gap-2 ${videoUrl ? "mb-3" : ""}`}>
                <PhotoGrid photos={clubPhotos} alt={`${club.name}${club.city ? ` ${club.city}` : ""} youth soccer, photo`} />
              </div>
            )}
            {videoUrl && <VideoEmbed url={videoUrl} />}
          </section>
        )}

        {clubTeams.length > 0 && (
          <section>
            <SectionHead title={`Teams (${clubTeams.length})`} edit={<EditSectionLink ownerId={ownerId} listingType="club" listingId={club.id} />} />
            <div className="sn-minicards">
              {clubTeams.map((t) => (
                <a key={t.id} href={`/teams/${t.slug}`}>
                  <h3>{t.name}</h3>
                  <p>{[t.ageGroup, t.level, t.gender].filter(Boolean).join(" · ")}{t.lookingForPlayers && <strong className="text-[#1d6b37]"> · Recruiting</strong>}</p>
                </a>
              ))}
            </div>
          </section>
        )}

        {club.mediaLinks && club.mediaLinks.length > 0 && (
          <section>
            <SectionHead title="Media" edit={<EditSectionLink ownerId={ownerId} listingType="club" listingId={club.id} />} />
            <div className="space-y-2">
              {club.mediaLinks.map((link, i) => (
                <a key={i} href={link.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 font-bold hover:text-[#c72532]">
                  <span className="truncate">{link.title || link.url}</span> ↗
                </a>
              ))}
            </div>
          </section>
        )}

        <Suspense fallback={<div className="h-24 bg-[var(--sn-ice)] rounded-2xl animate-pulse" />}>
          <ReviewSection listingType="club" listingId={club.id} />
        </Suspense>

        {club.sponsors && club.sponsors.length > 0 && <SponsorsSection sponsors={club.sponsors} />}

        <FeaturedArticles />
        <InternalLinkBlock type="club" />
        <AnytimeInlineCTA />
      </ProfileShell>
    </>
  );
}
