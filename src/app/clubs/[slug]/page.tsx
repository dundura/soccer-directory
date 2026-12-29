import { getClubBySlug, getClubSlugs, getTeamsByClubId, getListingOwner, getOpenGuestPostsForClub } from "@/lib/db";
import { externalUrl } from "@/components/snm/profile";
import { ProfileMedia } from "@/components/snm/club-profile";
import { OrgProfile, type OrgFact } from "@/components/mgp/org-profile";
import { ContactButton } from "@/components/snm/profile-client";
import { EditSectionLink } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { VideoEmbed } from "@/components/profile-ui";
import { AnnouncementSection } from "@/components/announcement-section";
import { SponsorsSection } from "@/components/sponsors-section";
import { PhotoGrid } from "@/components/photo-grid";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { getProfileEvents, webUrl, type ProfileEvent } from "@/lib/profile-events";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";

const DEFAULT_VIDEO = "https://youtu.be/JqombeGBALU"; // Anytime Soccer Training video for profiles without their own

export const revalidate = 3600;

function normalizeUrl(url?: string) { return url ? (url.startsWith("http") ? url : `https://${url}`) : undefined; }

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
  const { ogMeta, ownImage } = await import("@/lib/og");
const plainDescription = club.description
    ? club.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
    : `Youth soccer club in ${club.city}, ${club.state}`;
    return ogMeta(
    `${club.name} | Youth Soccer Club in ${club.city}, ${club.state}`,
    plainDescription,
    ownImage(club.imageUrl, club.teamPhoto, club.logo),
    `/clubs/${slug}`,
    { card: { group: "clubs", name: club.name, sub: [club.city, club.state].filter(Boolean).join(", ") } },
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
  const guestSpots = await getOpenGuestPostsForClub(club.id).catch(() => []);
  let events: ProfileEvent[] = [];
  try {
    events = await getProfileEvents({ listingType: "club", listingId: club.id, name: club.name, state: club.state, ownerId });
  } catch {
    events = [];
  }

  const pageUrl = `https://myguestplayers.com/clubs/${slug}`;
  const clubPhotos = club.photos && club.photos.length > 0 ? club.photos : []; // no stock placeholder photos
  const videoUrl = club.videoUrl || null; // the owner's own video (used in structured data)
  // About shows the owner's video, or the Anytime Soccer default when they never added one
  // (an owner who cleared the field on purpose, "", gets none).
  const aboutVideoUrl = videoUrl || (club.videoUrl === "" ? null : DEFAULT_VIDEO);
  const practiceSet = new Set((club.practiceSchedule || []).map((d) => d.trim().slice(0, 3).toLowerCase()));
  const practiceDays = ALL_DAYS.filter((d) => practiceSet.has(d.toLowerCase()));
  const website = webUrl(club.website);
  const edit = <EditSectionLink ownerId={ownerId} listingType="club" listingId={club.id} />;

  const ytIdClub = videoUrl ? (videoUrl.match(/(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([^?&\s]+)/) || [])[1] : null;

  const site = website ? website.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "") : "";
  const place = [club.city, club.state].filter(Boolean).join(", ");
  const mapUrl = club.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(club.address)}` : null;
  // Side card icon rows (same rows as the guest play listings; Neil 2026-12-26).
  const facts: OrgFact[] = [
    { icon: "trophy", label: "League", value: club.league ? (webUrl(club.leagueUrl) ? <a href={webUrl(club.leagueUrl)!} target="_blank" rel="noopener noreferrer">{club.league}</a> : club.league) : null },
    { icon: "shirt", label: "Players", value: [club.ageGroups, club.gender, club.level].map((v) => (v || "").trim()).filter(Boolean).join(" · ") || null },
    { icon: "users", label: "Teams", value: club.teamCount ? `${club.teamCount} teams` : null },
    { icon: "map-pin", label: "Practice location", value: club.address ? (mapUrl ? <a href={mapUrl} target="_blank" rel="noopener noreferrer">{club.address}</a> : club.address) : place || null },
    { icon: "calendar-days", label: "Practices", value: practiceDays.length ? practiceDays.join(", ") : null },
    { icon: "phone", label: "Phone", value: club.phone ? <a href={`tel:${club.phone.replace(/[^\d+]/g, "")}`}>{club.phone}</a> : null },
    { icon: "award", label: "Scholarships", value: club.scholarshipsAvailable === "Yes" ? "Available" : null },
    { icon: "user-round-plus", label: "Guest players", value: club.guestPlayersWelcomed === "Yes" ? "Welcome" : null },
    { icon: "globe", label: "Website", value: website ? <a href={website} target="_blank" rel="noopener noreferrer nofollow">{site}</a> : null },
    { icon: "share", label: "Follow", value: (webUrl(club.socialMedia?.instagram) || webUrl(club.socialMedia?.facebook)) ? (
      <span className="sp-follow">
        {webUrl(club.socialMedia?.instagram) && <a href={webUrl(club.socialMedia?.instagram)!} target="_blank" rel="noopener noreferrer">Instagram</a>}
        {webUrl(club.socialMedia?.instagram) && webUrl(club.socialMedia?.facebook) && " · "}
        {webUrl(club.socialMedia?.facebook) && <a href={webUrl(club.socialMedia?.facebook)!} target="_blank" rel="noopener noreferrer">Facebook</a>}
      </span>
    ) : null },
  ];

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
      <OrgProfile
        listingType="club"
        listingId={club.id}
        slug={slug}
        nameText={club.name}
        title={<InlineEditField ownerId={ownerId} listingType="club" listingId={club.id} field="name" value={club.name} display={club.name.trim()} tag="h1" />}
        location={place}
        logo={club.logo}
        photo={club.imageUrl || club.teamPhoto}
        photoPosition={club.heroImagePosition ?? undefined}
        useDirectoryArt={club.useDirectoryArt}
        tagline={club.tagline ? <InlineEditField ownerId={ownerId} listingType="club" listingId={club.id} field="tagline" value={club.tagline} tag="p" /> : undefined}
        facts={facts}
        events={events}
        aboutTitle="About the club"
        side={<div className="sp-posts sp-sideposts"><ListingPostsSidebar listingType="club" listingId={String(club.id)} slug={slug} ownerId={ownerId} /></div>}
        aboutVideo={aboutVideoUrl ? <VideoEmbed url={aboutVideoUrl} /> : undefined}
        about={club.description ? (
          <InlineEditField ownerId={ownerId} listingType="club" listingId={club.id} field="description" value={club.description} tag="div" className="sn-profiletext whitespace-pre-line [&>p]:mb-3 [&>p:last-child]:mb-0" multiline />
        ) : undefined}
        website={website}
        ownerId={ownerId}
        crumbs={[["Clubs", "/clubs"], [club.state, `/clubs?state=${encodeURIComponent(club.state)}`], [club.name]]}
        save={{ href: `/clubs/${slug}`, name: club.name, kind: "Club", place: `${club.city}, ${club.state}`, image: club.logo || club.teamPhoto || club.imageUrl }}
        shareUrl={pageUrl}
        /* Guest spots: open guest play listings of the club's teams (also on the guest play board). */
        guestSpots={guestSpots.map((g) => ({ id: g.id, slug: g.slug, title: g.title, eventName: g.eventName || undefined, eventDates: g.eventDates || undefined, ageGroup: g.ageGroup || undefined, position: g.position || undefined }))}
        guestPostHref="/guest-play/posts/new?kind=team"
      >
        {(club.announcementHeading || club.announcementText || club.announcementImage || club.announcementHeading2 || club.announcementText2 || club.announcementImage2 || club.announcementHeading3 || club.announcementText3 || club.announcementImage3) && (
          <div className="sp-block space-y-4">
            {(club.announcementHeading || club.announcementText || club.announcementImage) && <AnnouncementSection listingName={club.name} heading={club.announcementHeading} text={club.announcementText} image={club.announcementImage} ctaUrl={normalizeUrl(club.announcementCtaUrl || club.website)} ctaLabel={club.announcementCta || "Learn More →"} />}
            {(club.announcementHeading2 || club.announcementText2 || club.announcementImage2) && <AnnouncementSection listingName={club.name} heading={club.announcementHeading2} text={club.announcementText2} image={club.announcementImage2} ctaUrl={normalizeUrl(club.announcementCtaUrl2 || club.website)} ctaLabel={club.announcementCta2 || "Learn More →"} />}
            {(club.announcementHeading3 || club.announcementText3 || club.announcementImage3) && <AnnouncementSection listingName={club.name} heading={club.announcementHeading3} text={club.announcementText3} image={club.announcementImage3} ctaUrl={normalizeUrl(club.announcementCtaUrl3 || club.website)} ctaLabel={club.announcementCta3 || "Learn More →"} />}
          </div>
        )}




        <ProfileMedia
          listingType="club"
          listingId={club.id}
          name={club.name}
          photos={clubPhotos.length > 0 ? <div className="grid grid-cols-2 gap-2"><PhotoGrid photos={clubPhotos} alt={`${club.name}${club.city ? ` ${club.city}` : ""} youth soccer, photo`} /></div> : null}
          video={null}
        />

        <AmazonPicksStrip site="snm" placement="inline" />

        {club.openPositions && club.openPositions.length > 0 && (
          <section className="sp-block">
            <div className="sp-blockhead"><h2>Open positions</h2>{edit}</div>
            <div>
              {club.openPositions.map((pos, i) => (
                <div key={i} className="flex items-start justify-between gap-4 py-4 border-t border-[var(--sn-line)]">
                  <div className="min-w-0">
                    <h3 className="sn-h text-lg">{pos.title}</h3>
                    {pos.description && <p className="text-muted mt-1">{pos.description}</p>}
                  </div>
                  {pos.applyUrl ? (
                    <a href={externalUrl(pos.applyUrl)} target="_blank" rel="noopener noreferrer" className="sn-btn shrink-0">Apply ↗</a>
                  ) : (
                    <ContactButton panel="profile-contact" scroll icon="none" className="sn-btn shrink-0">Contact us</ContactButton>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {clubTeams.length > 0 && (
          <section className="sp-block">
            <div className="sp-blockhead"><h2>{`Teams (${clubTeams.length})`}</h2>{edit}</div>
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
          <section className="sp-block">
            <div className="sp-blockhead"><h2>In the news</h2>{edit}</div>
            <div className="space-y-2">
              {club.mediaLinks.map((link, i) => (
                <a key={i} href={link.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 font-bold hover:text-[#c72532]">
                  <span className="truncate">{link.title || link.url}</span> ↗
                </a>
              ))}
            </div>
          </section>
        )}

        {(club.fundraiserSlug || club.blogUrl) && (
          <section className="sp-block sp-links">
            {club.fundraiserSlug && <a className="sn-arrow" href={`/fundraiser/${club.fundraiserSlug}`}>Support {club.name}: donate →</a>}
            {club.blogUrl && <a className="sn-arrow" href={club.blogUrl}>Read about {club.name} →</a>}
          </section>
        )}

        {/* Reviews hidden for now (Neil 2026-12-19); ReviewSection is kept for later. */}

        {club.sponsors && club.sponsors.length > 0 && <div className="sp-block"><SponsorsSection sponsors={club.sponsors} /></div>}
      </OrgProfile>
    </>
  );
}
