import { getTeamBySlug, getTeamSlugs, getClubById, getListingOwner, getOpenGuestPostsForTeam } from "@/lib/db";
import { ProfileMedia } from "@/components/snm/club-profile";
import { OrgProfile, type OrgFact } from "@/components/mgp/org-profile";
import { EditSectionLink } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { VideoEmbed } from "@/components/profile-ui";
import { AnnouncementSection } from "@/components/announcement-section";
import { PhotoGrid } from "@/components/photo-grid";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { SponsorsSection } from "@/components/sponsors-section";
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
  const { ogMeta, ownImage } = await import("@/lib/og");
const plainDescription = team.description
    ? team.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
    : `${team.level} team for ${team.ageGroup} ${team.gender} in ${team.city}, ${team.state}`;
    return ogMeta(
    `${team.name} | Youth Soccer Team in ${team.city}, ${team.state}`,
    plainDescription,
    ownImage(team.imageUrl, team.teamPhoto, team.logo),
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

  let club: import("@/lib/types").Club | null = null, ownerId: string | null = null;
  try {
    [club, ownerId] = await Promise.all([
      team.clubId ? getClubById(team.clubId) : Promise.resolve(null),
      getListingOwner("team", slug),
    ]);
  } catch {
    club = null;
    ownerId = null;
  }
  let events: ProfileEvent[] = [];
  try {
    events = await getProfileEvents({ listingType: "team", listingId: team.id, name: team.name, state: team.state, ownerId, teamEvents: team.events, teamUpdatedAt: team.updatedAt, teamSlug: slug });
  } catch {
    events = [];
  }

  const pageUrl = `https://myguestplayers.com/teams/${slug}`;
  const teamPhotos = team.photos && team.photos.length > 0 ? team.photos : []; // no stock placeholder photos
  const videoUrl = team.videoUrl || null; // the owner's own video (used in structured data)
  // About shows the owner's video, or the Anytime Soccer default when they never added one
  // (an owner who cleared the field on purpose, "", gets none).
  const aboutVideoUrl = videoUrl || (team.videoUrl === "" ? null : DEFAULT_VIDEO);
  const practiceSet = new Set((team.practiceSchedule || []).map((d) => d.trim().slice(0, 3).toLowerCase()));
  const practiceDays = ALL_DAYS.filter((d) => practiceSet.has(d.toLowerCase()));
  const clubName = club ? club.name : team.clubName;
  const edit = <EditSectionLink ownerId={ownerId} listingType="team" listingId={team.id} />;

  // NPL is now the National 1 League (N1) (Neil 2026-12-24).
  const n1 = (v?: string | null) => (v ? v.trim().replace(/\bNPL\b/g, "National 1 League (N1)") : v);
  const season = n1(team.season);
  const mapUrl = team.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(team.address)}` : null;
  const instagram = webUrl(team.socialMedia?.instagram);
  const facebook = webUrl(team.socialMedia?.facebook);

  const website = webUrl(club?.website);
  const site = website ? website.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "") : "";
  const place = [team.city?.trim(), team.state?.trim()].filter(Boolean).join(", ");
  // Side card icon rows (same rows as the guest play listings; Neil 2026-12-26).
  const facts: OrgFact[] = [
    { icon: "shield", label: "Club", value: clubName ? (club ? <a href={`/clubs/${club.slug}`}>{clubName}</a> : clubName) : null },
    { icon: "user-round", label: "Coach", value: team.coach || null },
    { icon: "trophy", label: season && /^\d{4}/.test(season) ? "Season" : "League", value: season || null },
    { icon: "shirt", label: "Team", value: [team.ageGroup, team.gender, n1(team.level)].map((v) => (v || "").trim()).filter(Boolean).join(" · ") || null },
    { icon: "user-round-plus", label: "Recruiting", value: team.lookingForPlayers ? (team.positionsNeeded ? `Looking for players: ${team.positionsNeeded}` : "Looking for players") : null },
    { icon: "map-pin", label: "Practice location", value: team.address ? (mapUrl ? <a href={mapUrl} target="_blank" rel="noopener noreferrer">{team.address}</a> : team.address) : place || null },
    { icon: "calendar-days", label: "Practices", value: practiceDays.length ? practiceDays.join(", ") : null },
    { icon: "phone", label: "Phone", value: team.phone ? <a href={`tel:${team.phone.replace(/[^\d+]/g, "")}`}>{team.phone}</a> : null },
    { icon: "calendar-check", label: "Annual tournaments", value: team.annualTournaments && team.annualTournaments.length ? team.annualTournaments.join(", ") : null },
    { icon: "award", label: "Scholarships", value: team.scholarshipsAvailable === "Yes" ? "Available" : null },
    { icon: "users", label: "Guest players", value: team.guestPlayersWelcomed === "Yes" ? "Welcome" : null },
    { icon: "globe", label: "Website", value: website ? <a href={website} target="_blank" rel="noopener noreferrer nofollow">{site}</a> : null },
    { icon: "share", label: "Follow", value: (instagram || facebook) ? (
      <span className="sp-follow">
        {instagram && <a href={instagram} target="_blank" rel="noopener noreferrer">Instagram</a>}
        {instagram && facebook && " · "}
        {facebook && <a href={facebook} target="_blank" rel="noopener noreferrer">Facebook</a>}
      </span>
    ) : null },
  ];

  return (
    <OrgProfile
      listingType="team"
      listingId={team.id}
      slug={slug}
      nameText={team.name}
      title={<InlineEditField ownerId={ownerId} listingType="team" listingId={team.id} field="name" value={team.name} display={team.name.trim()} tag="h1" />}
      location={place}
      logo={team.logo}
      photo={team.imageUrl || team.teamPhoto}
      photoPosition={team.heroImagePosition ?? undefined}
      useDirectoryArt={team.useDirectoryArt}
      tagline={team.tagline ? <InlineEditField ownerId={ownerId} listingType="team" listingId={team.id} field="tagline" value={team.tagline} tag="p" /> : undefined}
      facts={facts}
      events={events}
      side={<div className="sp-posts sp-sideposts"><ListingPostsSidebar listingType="team" listingId={String(team.id)} slug={slug} ownerId={ownerId} /></div>}
      aboutTitle="About the team"
      aboutVideo={aboutVideoUrl ? <VideoEmbed url={aboutVideoUrl} /> : undefined}
      about={team.description ? (
        <InlineEditField ownerId={ownerId} listingType="team" listingId={team.id} field="description" value={team.description} tag="div" className="sn-profiletext whitespace-pre-line [&>p]:mb-3 [&>p:last-child]:mb-0" multiline />
      ) : undefined}
      website={website}
      ownerId={ownerId}
      crumbs={[["Teams", "/teams"], [team.state, `/teams?state=${encodeURIComponent(team.state)}`], [team.name]]}
      save={{ href: `/teams/${slug}`, name: team.name, kind: "Team", place: `${team.city?.trim()}, ${team.state}`, image: team.logo || team.teamPhoto || team.imageUrl }}
      shareUrl={pageUrl}
      /* Guest spots: the team's MyGuestPlayers listings (guest_posts.team_id), also on the guest play board. */
      guestSpots={guestSpots.map((g) => ({ id: g.id, slug: g.slug, title: g.title, eventName: g.eventName || undefined, eventDates: g.eventDates || undefined, ageGroup: g.ageGroup || undefined, position: g.position || undefined }))}
      guestPostHref={`/guest-play/posts/new?kind=team&teamId=${encodeURIComponent(team.id)}&teamName=${encodeURIComponent(team.name)}`}
      announcements={(team.announcementHeading || team.announcementText || team.announcementImage || team.announcementHeading2 || team.announcementText2 || team.announcementImage2 || team.announcementHeading3 || team.announcementText3 || team.announcementImage3) && (
        <div className="an-list">
          {(team.announcementHeading || team.announcementText || team.announcementImage) && <AnnouncementSection heading={team.announcementHeading} text={team.announcementText} image={team.announcementImage} ctaUrl={normalizeUrl(team.announcementCtaUrl || club?.website)} ctaLabel={team.announcementCta || "Learn More →"} />}
          {(team.announcementHeading2 || team.announcementText2 || team.announcementImage2) && <AnnouncementSection heading={team.announcementHeading2} text={team.announcementText2} image={team.announcementImage2} ctaUrl={normalizeUrl(team.announcementCtaUrl2 || club?.website)} ctaLabel={team.announcementCta2 || "Learn More →"} />}
          {(team.announcementHeading3 || team.announcementText3 || team.announcementImage3) && <AnnouncementSection heading={team.announcementHeading3} text={team.announcementText3} image={team.announcementImage3} ctaUrl={normalizeUrl(team.announcementCtaUrl3 || club?.website)} ctaLabel={team.announcementCta3 || "Learn More →"} />}
        </div>
      )}
    >
      <ProfileMedia
        listingType="team"
        listingId={team.id}
        name={team.name}
        photos={teamPhotos.length > 0 ? <div className="grid grid-cols-2 gap-2"><PhotoGrid photos={teamPhotos} alt={`${team.name}${team.city ? ` ${team.city}` : ""} youth soccer, photo`} /></div> : null}
        video={null}
      />

      <AmazonPicksStrip site="snm" placement="inline" />

      {team.mediaLinks && team.mediaLinks.length > 0 && (
        <section className="sp-block">
          <div className="sp-blockhead"><h2>In the news</h2>{edit}</div>
          <div className="space-y-2">
            {team.mediaLinks.map((link, i) => (
              <a key={i} href={link.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 font-bold hover:text-[#c72532]">
                <span className="truncate">{link.title || link.url}</span> ↗
              </a>
            ))}
          </div>
        </section>
      )}

      {team.fundraiserSlug && (
        <section className="sp-block sp-links">
          <a className="sn-arrow" href={`/fundraiser/${team.fundraiserSlug}`}>Support {team.name}: donate →</a>
        </section>
      )}

      {/* Reviews hidden for now (Neil 2026-12-19); ReviewSection is kept for later. */}


      {team.sponsors && team.sponsors.length > 0 && <div className="sp-block"><SponsorsSection sponsors={team.sponsors} /></div>}
    </OrgProfile>
  );
}
