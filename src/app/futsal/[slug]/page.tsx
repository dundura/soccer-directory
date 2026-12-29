import { getFutsalTeamBySlug, getFutsalTeamSlugs, getListingOwner } from "@/lib/db";
import { ManageListingButton, EditSectionLink } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { VideoEmbed } from "@/components/profile-ui";
import { AnytimeInlineCTA } from "@/components/ui";
import { InternalLinkBlock } from "@/components/internal-link-block";
import { FeaturedArticles } from "@/components/featured-articles";
import { PhotoGrid } from "@/components/photo-grid";
import { ReviewSection } from "@/components/review-section";
import { OrgFrame, OrgFacts, OrgSideImage, OrgSideFooter } from "@/components/mgp/org-profile";
import { ClampText } from "@/components/mgp/listing-side";
import { defaultListingImage } from "@/lib/mgp-default-images";
import { Crumbs } from "@/components/snm/cards";
import { SaveButton } from "@/components/snm/saved";
import { ShareLink } from "@/components/snm/share-link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SponsorsSection } from "@/components/sponsors-section";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { ListingEventsSection, ListingEventsSidebar } from "@/components/listing-events-section";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";

export const revalidate = 3600;

const DEFAULT_SIDEBAR_PHOTO = "https://media.anytime-soccer.com/wp-content/uploads/2026/02/futsal.png";
const DEFAULT_HERO_PHOTO = "https://media.anytime-soccer.com/wp-content/uploads/2026/02/futsal-scaled.jpg";
const DEFAULT_PHOTOS = [
  "https://media.anytime-soccer.com/wp-content/uploads/2026/02/ecln_boys.jpg",
  "https://media.anytime-soccer.com/wp-content/uploads/2026/02/ecnl_girls.jpg",
];
const DEFAULT_LOGO = "https://media.anytime-soccer.com/wp-content/uploads/2026/02/ast_logo_shield_only_blue.png";
const DEFAULT_VIDEO = "https://youtu.be/JqombeGBALU";


type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    const slugs = await getFutsalTeamSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const team = await getFutsalTeamBySlug(slug);
  if (!team) return {};
  const { ogMeta, ownImage } = await import("@/lib/og");
const plainDescription = team.description
    ? team.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
    : `${team.level} futsal team for ${team.ageGroup} ${team.gender} in ${team.city}, ${team.state}`;
    return ogMeta(
    `${team.name} | Futsal Team in ${team.city}, ${team.state}`,
    plainDescription,
    ownImage(team.imageUrl, team.teamPhoto, team.logo),
    `/futsal/${slug}`,
    { card: { group: "futsal", name: team.name, sub: [team.city, team.state].filter(Boolean).join(", ") } },
  );
}

export default async function FutsalDetailPage({ params }: Props) {
  const { slug } = await params;
  const team = await getFutsalTeamBySlug(slug);
  if (!team) notFound();
  const ownerId = await getListingOwner("futsal", slug);

  const pageUrl = `https://myguestplayers.com/futsal/${slug}`;
  const heroPhoto = team.imageUrl || team.teamPhoto || DEFAULT_HERO_PHOTO;
  const teamPhotos = team.photos && team.photos.length > 0 ? team.photos : DEFAULT_PHOTOS;
  const logo = team.logo || DEFAULT_LOGO;
  const videoUrl = team.videoUrl === undefined || team.videoUrl === null ? DEFAULT_VIDEO : team.videoUrl || null;
  const practiceSet = new Set(
    (team.practiceSchedule || []).map((d) => d.trim().slice(0, 3).toLowerCase())
  );

  const place = [team.city, team.state].filter(Boolean).join(", ");
  const own = (u?: string | null) => (u && u !== DEFAULT_HERO_PHOTO && u !== DEFAULT_SIDEBAR_PHOTO && u !== DEFAULT_LOGO ? u : null);
  const sideSrc = own(team.previewImage || team.teamPhoto || team.imageUrl);
  const ownLogo = own(team.logo);
  void heroPhoto; void logo; void practiceSet;

  // Same template as clubs, teams and the guest play listings (Neil 2026-12-26: "everything is the same").
  return (
    <OrgFrame
      title={<InlineEditField ownerId={ownerId} listingType="futsal" listingId={team.id} field="name" value={team.name} display={team.name.trim()} tag="h1" />}
      titleText={team.name}
      sub={place}
      pic={ownLogo || own(team.imageUrl || team.teamPhoto)}
      picIsLogo={!!ownLogo}
      heroImage={own(team.imageUrl || team.teamPhoto) || defaultListingImage(`/futsal/${slug}`, "inner", `${team.name} ${team.gender || ""}`)}
      heroPosition={team.heroImagePosition ?? 45}
      crumbs={<Crumbs items={[["Futsal", "/futsal"], [team.state, `/futsal?state=${encodeURIComponent(team.state)}`], [team.name]]} />}
      tools={<><SaveButton item={{ href: `/futsal/${slug}`, name: team.name, kind: "Futsal", place, image: team.logo || team.teamPhoto || team.imageUrl }} withText /><ShareLink url={pageUrl} title={team.name} /><ManageListingButton ownerId={ownerId} listingType="futsal" listingId={team.id} /></>}
      sideImage={<OrgSideImage src={sideSrc} fallback={defaultListingImage(`/futsal/${slug}`, "thumb", `${team.name} ${team.gender || ""}`)} alt={team.name} position={team.heroImagePosition ?? 45} />}
      side={(
        <>
          <OrgFacts facts={[
            { icon: "shield", label: "Club", value: team.clubName || null },
            { icon: "user-round", label: "Coach", value: team.coach || null },
            { icon: "shirt", label: "Team", value: [team.ageGroup, team.gender, team.level].map((v) => (v || "").trim()).filter(Boolean).join(" · ") || null },
            { icon: "flag", label: "Format", value: team.format || null },
            { icon: "trophy", label: "Season", value: team.season || null },
            { icon: "user-round-plus", label: "Recruiting", value: team.lookingForPlayers ? (team.positionsNeeded ? `Yes: ${team.positionsNeeded}` : "Roster spots available") : null },
            { icon: "calendar-days", label: "Practices", value: team.practiceSchedule && team.practiceSchedule.length > 0 ? team.practiceSchedule.join(", ") : null },
            { icon: "map-pin", label: "Location", value: team.address || place || null },
            { icon: "phone", label: "Phone", value: team.phone ? <a href={`tel:${team.phone.replace(/[^\d+]/g, "")}`}>{team.phone}</a> : null },
            { icon: "share", label: "Follow", value: team.socialMedia && (team.socialMedia.instagram || team.socialMedia.facebook) ? (
              <span>
                {team.socialMedia.instagram && <a href={team.socialMedia.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>}
                {team.socialMedia.instagram && team.socialMedia.facebook && " · "}
                {team.socialMedia.facebook && <a href={team.socialMedia.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>}
              </span>
            ) : null },
          ]} />
          <a className="mg-btn mg-primary" href={`/contact/futsal/${slug}`}>Contact team</a>
          <OrgSideFooter />
          <div className="op-shellside">
            <ListingPostsSidebar listingType="futsal" listingId={String(team.id)} slug={slug} ownerId={ownerId} />
            <ListingEventsSidebar listingType="futsal" listingId={String(team.id)} listingSlug={slug} ownerId={ownerId} />
          </div>
        </>
      )}
    >
      {(team.description || team.tagline) && (
        <section className="mg-about" aria-labelledby="mg-about-h">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="mg-about-h" className="mg-disp">About the team</h2>
            <EditSectionLink ownerId={ownerId} listingType="futsal" listingId={team.id} />
          </div>
          {team.tagline && <div className="op-tagline"><InlineEditField ownerId={ownerId} listingType="futsal" listingId={team.id} field="tagline" value={team.tagline} tag="p" /></div>}
          {team.description && (
            <div className="mg-about-text op-abouttext">
              <ClampText>
                <InlineEditField ownerId={ownerId} listingType="futsal" listingId={team.id} field="description" value={team.description} tag="div" className="sn-profiletext whitespace-pre-line [&>p]:mb-2 [&>p:last-child]:mb-0" multiline />
              </ClampText>
            </div>
          )}
        </section>
      )}

      <div className="op-shell">
        {/* Events */}
        <ListingEventsSection listingType="futsal" listingId={team.id} listingSlug={slug} ownerId={ownerId} />

        {/* Photos & Video */}
        <section>
          <div className="sn-sectionhead flex items-center justify-between mb-3.5">
            <h2>Photos &amp; video</h2>
            <EditSectionLink ownerId={ownerId} listingType="futsal" listingId={team.id} />
          </div>
          <div className={`grid grid-cols-2 gap-2.5 ${videoUrl ? "mb-4" : ""}`}>
            <PhotoGrid photos={teamPhotos} alt="Futsal photo" />
          </div>
          {videoUrl && <VideoEmbed url={videoUrl} />}
        </section>

        {team.sponsors && team.sponsors.length > 0 && <div><SponsorsSection sponsors={team.sponsors} /></div>}
        <ReviewSection listingType="futsal" listingId={team.id} />
      </div>
      <AmazonPicksStrip site="snm" placement="inline" />
      <FeaturedArticles />
      <InternalLinkBlock type="futsal" />
      <AnytimeInlineCTA />
    </OrgFrame>
  );
}
