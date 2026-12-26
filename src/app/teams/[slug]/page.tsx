import { getTeamBySlug, getTeamSlugs, getClubById, getListingOwner, getOpenGuestPostsForTeam } from "@/lib/db";
import { ProfileMedia } from "@/components/snm/club-profile";
import { TeamProfile, type TeamDetail } from "@/components/mgp/team-profile";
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

  const details: [string, string, React.ReactNode][] = [
    ["shield", "Club", clubName ? (club ? <a href={`/clubs/${club.slug}`}>{clubName}</a> : clubName) : null],
    ["user-round", "Coach", team.coach || null],
    ["trophy", season && /^\d{4}/.test(season) ? "Season" : "League", season || null],
    ["user-round-plus", "Recruiting", team.lookingForPlayers ? (team.positionsNeeded ? `Yes: ${team.positionsNeeded}` : "Yes") : null],
    ["calendar-days", "Practices", practiceDays.length ? practiceDays.join(", ") : null],
    ["map-pin", "Practice location", team.address ? (mapUrl ? <a href={mapUrl} target="_blank" rel="noopener noreferrer">{team.address}</a> : team.address) : null],
    ["phone", "Phone", team.phone ? <a href={`tel:${team.phone.replace(/[^\d+]/g, "")}`}>{team.phone}</a> : null],
    ["calendar-check", "Annual tournaments", team.annualTournaments && team.annualTournaments.length ? team.annualTournaments.join(", ") : null],
    ["award", "Scholarships", team.scholarshipsAvailable === "Yes" ? "Available" : null],
    ["users", "Guest players", team.guestPlayersWelcomed === "Yes" ? "Welcome" : null],
    ["share", "Follow", (instagram || facebook) ? (
      <span className="sp-follow">
        {instagram && <a href={instagram} target="_blank" rel="noopener noreferrer">Instagram</a>}
        {facebook && <a href={facebook} target="_blank" rel="noopener noreferrer">Facebook</a>}
      </span>
    ) : null],
  ];
  const shownDetails: TeamDetail[] = details.filter(([, , v]) => v).map(([icon, label, value]) => ({ icon, label, value }));

  return (
    <TeamProfile
      listingId={team.id}
      slug={slug}
      nameText={team.name}
      title={<InlineEditField ownerId={ownerId} listingType="team" listingId={team.id} field="name" value={team.name} tag="h1" />}
      logo={team.logo}
      photo={team.imageUrl || team.teamPhoto}
      photoPosition={team.heroImagePosition ?? undefined}
      useDirectoryArt={team.useDirectoryArt}
      tagline={team.tagline ? <InlineEditField ownerId={ownerId} listingType="team" listingId={team.id} field="tagline" value={team.tagline} tag="p" /> : undefined}
      chips={[
        { icon: "map-pin", label: "Location", value: [team.city?.trim(), team.state?.trim()].filter(Boolean).join(", ") },
        { icon: "users", label: "Age group", value: team.ageGroup },
        { icon: "user-round", label: "Gender", value: team.gender },
        { icon: "chart-no-axes-column", label: "Level", value: n1(team.level) },
      ]}
      events={events}
      side={<div className="sp-posts sp-sideposts"><ListingPostsSidebar listingType="team" listingId={String(team.id)} slug={slug} ownerId={ownerId} /></div>}
      aboutVideo={aboutVideoUrl ? <VideoEmbed url={aboutVideoUrl} /> : undefined}
      about={team.description ? (
        <div className="sp-abouttext">
          <InlineEditField ownerId={ownerId} listingType="team" listingId={team.id} field="description" value={team.description} tag="div" className="sn-profiletext whitespace-pre-line [&>p]:mb-3 [&>p:last-child]:mb-0" multiline />
        </div>
      ) : undefined}
      details={shownDetails}
      website={webUrl(club?.website)}
      ownerId={ownerId}
      crumbs={[["Teams", "/teams"], [team.state, `/teams?state=${encodeURIComponent(team.state)}`], [team.name]]}
      save={{ href: `/teams/${slug}`, name: team.name, kind: "Team", place: `${team.city?.trim()}, ${team.state}`, image: team.logo || team.teamPhoto || team.imageUrl }}
      shareUrl={pageUrl}
      guestSpots={guestSpots.length > 0 ? (
        /* Guest spots from MyGuestPlayers (one team, two sites; Neil 2026-12-17) */
        <>
          <h2 id="tp-spots-h">Looking for guest players.</h2>
          <ul className="tp-spotlist">
            {guestSpots.map((g) => (
              <li key={g.id}>
                <a href={`https://myguestplayers.com/guest-play/posts/${g.slug}`}>
                  <span className="min-w-0">
                    <b>{g.eventName || g.title}</b>
                    <small>{[g.eventDates, g.ageGroup, g.position].filter(Boolean).join(" · ")}</small>
                  </span>
                  <span className="sn-btn">Request to play ›</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      ) : undefined}
    >
      {(team.announcementHeading || team.announcementText || team.announcementImage || team.announcementHeading2 || team.announcementText2 || team.announcementImage2 || team.announcementHeading3 || team.announcementText3 || team.announcementImage3) && (
        <div className="sp-block tp-ann">
          {(team.announcementHeading || team.announcementText || team.announcementImage) && <AnnouncementSection heading={team.announcementHeading} text={team.announcementText} image={team.announcementImage} ctaUrl={normalizeUrl(team.announcementCtaUrl || club?.website)} ctaLabel={team.announcementCta || "Learn More →"} />}
          {(team.announcementHeading2 || team.announcementText2 || team.announcementImage2) && <AnnouncementSection heading={team.announcementHeading2} text={team.announcementText2} image={team.announcementImage2} ctaUrl={normalizeUrl(team.announcementCtaUrl2 || club?.website)} ctaLabel={team.announcementCta2 || "Learn More →"} />}
          {(team.announcementHeading3 || team.announcementText3 || team.announcementImage3) && <AnnouncementSection heading={team.announcementHeading3} text={team.announcementText3} image={team.announcementImage3} ctaUrl={normalizeUrl(team.announcementCtaUrl3 || club?.website)} ctaLabel={team.announcementCta3 || "Learn More →"} />}
        </div>
      )}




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
    </TeamProfile>
  );
}
