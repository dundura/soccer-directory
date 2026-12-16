import { Suspense } from "react";
import { getGuestBySlug, getGuestSlugs, getListingOwner } from "@/lib/db";
import { InternalLinkBlock } from "@/components/internal-link-block";
import { ManageListingButton } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { SocialLinks } from "@/components/profile-ui";
import { MgpPage, metaLine } from "@/components/mgp/mgp-ui";
import { TeamListingView } from "@/components/mgp/team-listing-view";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { ReviewSection } from "@/components/review-section";
import { RequestSpotForm } from "./request-spot-form";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SponsorsSection } from "@/components/sponsors-section";
import { ListingEventsSection } from "@/components/listing-events-section";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    const slugs = await getGuestSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const opp = await getGuestBySlug(slug);
  if (!opp) return {};
  const { ogMeta } = await import("@/lib/og");
  return ogMeta(
    `${opp.teamName} — Guest Player Opportunity | ${opp.tournament}`,
    opp.description || `${opp.level} guest player opportunity for ${opp.ageGroup} ${opp.gender} at ${opp.tournament} in ${opp.city}, ${opp.state}`,
    opp.imageUrl || opp.teamPhoto || opp.logo,
    `/guest-play/${slug}`,
  );
}

export default async function GuestDetailPage({ params }: Props) {
  const { slug } = await params;
  const opp = await getGuestBySlug(slug);
  if (!opp) notFound();
  const ownerId = await getListingOwner("guest", slug);
  const location = [opp.city, opp.state].filter(Boolean).join(", ");
  const photos = [opp.teamPhoto && !opp.teamPhoto.includes("idf.webp") ? opp.teamPhoto : undefined, ...(opp.photos || [])]
    .filter((p): p is string => !!p);

  return (
    <MgpPage>
      <TeamListingView
        titleText={opp.teamName}
        title={<InlineEditField ownerId={ownerId} listingType="guest" listingId={opp.id} field="teamName" value={opp.teamName} tag="h1" className="text-3xl sm:text-[42px] font-bold leading-tight text-primary" />}
        subtitle={metaLine([[opp.ageGroup, opp.gender].filter(Boolean).join(" "), location])}
        event={opp.tournament}
        dates={opp.dates}
        level={opp.level}
        positions={opp.positionsNeeded}
        description={opp.description ? (
          <InlineEditField ownerId={ownerId} listingType="guest" listingId={opp.id} field="description" value={opp.description} tag="div" className="[&>p]:mb-2 [&>p:last-child]:mb-0" multiline />
        ) : undefined}
        photos={photos.slice(0, 6)}
        videoUrl={opp.videoUrl}
        originalPostUrl={opp.originalPostUrl}
        ownerControls={<ManageListingButton ownerId={ownerId} listingType="guest" listingId={opp.id} />}
        requestForm={<RequestSpotForm teamName={opp.teamName} tournament={opp.tournament} slug={slug} />}
      />

      {/* Existing listing extras (owner-managed); each renders nothing when empty. */}
      <div className="mt-10 space-y-8">
        {opp.phone && <p className="text-[15px] text-muted">Phone: <span className="text-primary font-medium">{opp.phone}</span></p>}
        <ListingEventsSection listingType="guest" listingId={opp.id} listingSlug={slug} ownerId={ownerId} />
        <ListingPostsSidebar listingType="guest" listingId={opp.id} slug={slug} ownerId={ownerId} />
        <Suspense fallback={null}>
          <ReviewSection listingType="guest" listingId={opp.id} />
        </Suspense>
        {opp.socialMedia && (opp.socialMedia.facebook || opp.socialMedia.instagram) && (
          <SocialLinks facebook={opp.socialMedia.facebook} instagram={opp.socialMedia.instagram} />
        )}
        {opp.sponsors && opp.sponsors.length > 0 && <SponsorsSection sponsors={opp.sponsors} />}
        <InternalLinkBlock type="guest-play" />
      </div>
    </MgpPage>
  );
}
