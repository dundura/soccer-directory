import { getTeamBySlug, getTeamSlugs, getClubById, getListingOwner, getSimilarTeams, getOpenGuestPostsForTeam } from "@/lib/db";
import { ClubTeamProfile, ProfileMedia } from "@/components/snm/club-profile";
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
  let events: ProfileEvent[] = [];
  try {
    events = await getProfileEvents({ listingType: "team", listingId: team.id, name: team.name, state: team.state, ownerId, teamEvents: team.events, teamUpdatedAt: team.updatedAt });
  } catch {
    events = [];
  }

  const pageUrl = `https://www.soccer-near-me.com/teams/${slug}`;
  const teamPhotos = team.photos && team.photos.length > 0 ? team.photos : []; // no stock placeholder photos
  const videoUrl = team.videoUrl || null; // the owner's own video (used in structured data)
  // About shows the owner's video, or the Anytime Soccer default when they never added one
  // (an owner who cleared the field on purpose, "", gets none).
  const aboutVideoUrl = videoUrl || (team.videoUrl === "" ? null : DEFAULT_VIDEO);
  const practiceSet = new Set((team.practiceSchedule || []).map((d) => d.trim().slice(0, 3).toLowerCase()));
  const practiceDays = ALL_DAYS.filter((d) => practiceSet.has(d.toLowerCase()));
  const clubName = club ? club.name : team.clubName;
  const edit = <EditSectionLink ownerId={ownerId} listingType="team" listingId={team.id} />;

  const details: [string, React.ReactNode][] = [
    ["Club", clubName ? (club ? <a href={`/clubs/${club.slug}`}>{clubName}</a> : clubName) : null],
    ["Coach", team.coach || null],
    ["League", team.season || null],
    ["Recruiting", team.lookingForPlayers ? (team.positionsNeeded ? `Yes: ${team.positionsNeeded}` : "Yes") : null],
    ["Practices", practiceDays.length ? practiceDays.join(", ") : null],
    ["Practice location", team.address || null],
    ["Phone", team.phone ? <a href={`tel:${team.phone.replace(/[^\d+]/g, "")}`}>{team.phone}</a> : null],
    ["Annual tournaments", team.annualTournaments && team.annualTournaments.length ? team.annualTournaments.join(", ") : null],
    ["Scholarships", team.scholarshipsAvailable === "Yes" ? "Available" : null],
    ["Guest players", team.guestPlayersWelcomed === "Yes" ? "Welcome" : null],
    ["Follow", (team.socialMedia?.instagram || team.socialMedia?.facebook) ? (
      <span className="sp-follow">
        {webUrl(team.socialMedia?.instagram) && <a href={webUrl(team.socialMedia?.instagram)!} target="_blank" rel="noopener noreferrer">Instagram</a>}
        {webUrl(team.socialMedia?.facebook) && <a href={webUrl(team.socialMedia?.facebook)!} target="_blank" rel="noopener noreferrer">Facebook</a>}
      </span>
    ) : null],
  ];
  const shownDetails = details.filter(([, v]) => v);

  return (
    <ClubTeamProfile
      listingType="team"
      listingId={team.id}
      slug={slug}
      nameText={team.name}
      title={<InlineEditField ownerId={ownerId} listingType="team" listingId={team.id} field="name" value={team.name} tag="h1" />}
      logo={team.logo}
      photo={team.imageUrl || team.teamPhoto}
      photoPosition={team.heroImagePosition ?? undefined}
      useDirectoryArt={team.useDirectoryArt}
      tagline={team.tagline ? <InlineEditField ownerId={ownerId} listingType="team" listingId={team.id} field="tagline" value={team.tagline} tag="p" /> : undefined}
      facts={[
        { icon: "map-pin", label: "Location", value: [team.city, team.state].filter(Boolean).join(", ") },
        { icon: "users", label: "Age group", value: team.ageGroup },
        { icon: "user-round", label: "Gender", value: team.gender },
        { icon: "chart-no-axes-column", label: "Level", value: team.level },
      ]}
      events={events}
      aboutTitle="About the team"
      aboutVideo={aboutVideoUrl ? <VideoEmbed url={aboutVideoUrl} /> : undefined}
      about={team.description ? (
        <div className="sp-abouttext">
          <InlineEditField ownerId={ownerId} listingType="team" listingId={team.id} field="description" value={team.description} tag="div" className="sn-profiletext whitespace-pre-line [&>p]:mb-3 [&>p:last-child]:mb-0" multiline />
        </div>
      ) : undefined}
      aboutExtra={shownDetails.length > 0 ? (
        <>
          <dl className="sp-detaillist">
            {shownDetails.slice(0, 5).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          {shownDetails.length > 5 && (
            <details className="sp-glancemore">
              <summary>More</summary>
              <dl className="sp-detaillist">
                {shownDetails.slice(5).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>
            </details>
          )}
        </>
      ) : undefined}
      website={webUrl(club?.website)}
      ownerId={ownerId}
      crumbs={[["Teams", "/teams"], [team.state, `/teams?state=${encodeURIComponent(team.state)}`], [team.name]]}
      save={{ href: `/teams/${slug}`, name: team.name, kind: "Team", place: `${team.city}, ${team.state}`, image: team.logo || team.teamPhoto || team.imageUrl }}
      shareUrl={pageUrl}
    >
      {/* Guest spots from MyGuestPlayers (one team, two sites; Neil 2026-12-17) */}
      {guestSpots.length > 0 && (
        <section className="sp-block">
          <div className="sp-blockhead"><h2>Looking for guest players</h2></div>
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

      {(team.announcementHeading || team.announcementText || team.announcementImage || team.announcementHeading2 || team.announcementText2 || team.announcementImage2 || team.announcementHeading3 || team.announcementText3 || team.announcementImage3) && (
        <div className="sp-block space-y-4">
          {(team.announcementHeading || team.announcementText || team.announcementImage) && <AnnouncementSection heading={team.announcementHeading} text={team.announcementText} image={team.announcementImage} ctaUrl={normalizeUrl(team.announcementCtaUrl || club?.website)} ctaLabel={team.announcementCta || "Learn More →"} />}
          {(team.announcementHeading2 || team.announcementText2 || team.announcementImage2) && <AnnouncementSection heading={team.announcementHeading2} text={team.announcementText2} image={team.announcementImage2} ctaUrl={normalizeUrl(team.announcementCtaUrl2 || club?.website)} ctaLabel={team.announcementCta2 || "Learn More →"} />}
          {(team.announcementHeading3 || team.announcementText3 || team.announcementImage3) && <AnnouncementSection heading={team.announcementHeading3} text={team.announcementText3} image={team.announcementImage3} ctaUrl={normalizeUrl(team.announcementCtaUrl3 || club?.website)} ctaLabel={team.announcementCta3 || "Learn More →"} />}
        </div>
      )}

      <div className="sp-posts"><ListingPostsSidebar listingType="team" listingId={String(team.id)} slug={slug} ownerId={ownerId} /></div>

      <ProfileMedia
        listingType="team"
        listingId={team.id}
        name={team.name}
        photos={teamPhotos.length > 0 ? <div className="grid grid-cols-2 gap-2"><PhotoGrid photos={teamPhotos} alt={`${team.name}${team.city ? ` ${team.city}` : ""} youth soccer, photo`} /></div> : null}
        video={null}
      />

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

      {similarTeams.length > 0 && (
        <section className="sp-block">
          <div className="sp-blockhead"><h2>Similar teams</h2></div>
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

      {team.sponsors && team.sponsors.length > 0 && <div className="sp-block"><SponsorsSection sponsors={team.sponsors} /></div>}
    </ClubTeamProfile>
  );
}
