import { getGuestBySlug, getGuestSlugs, getListingOwner } from "@/lib/db";
import { InternalLinkBlock } from "@/components/internal-link-block";
import { ManageListingButton } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { SocialLinks } from "@/components/profile-ui";
import { metaLine } from "@/components/mgp/mgp-ui";
import { TeamListingView } from "@/components/mgp/team-listing-view";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { RequestSpotForm } from "./request-spot-form";
import { notFound } from "next/navigation";
import { hasEnded } from "@/lib/listing-dates";
import { getRequestCount } from "@/lib/mgp-engagement";
import { MarkFilledButton } from "@/components/mgp/mark-filled";
import { LISTING_DESCRIPTION_MAX, LISTING_TITLE_MAX, displayValue, joinParts, listingHeadline, listingHeadlineText, plainText } from "@/lib/listing-text";
import { listingImage } from "@/lib/safe-url";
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
  const event = displayValue(opp.tournament);
  return ogMeta(
    `${listingHeadlineText(opp.tournament, opp.teamName)} | Guest Player Opportunity`,
    plainText(opp.description) || `${joinParts([opp.level, "guest player opportunity for", joinParts([opp.ageGroup, opp.gender], " ")], " ")}${event ? ` at ${event}` : ""} in ${joinParts([opp.city, opp.state], ", ")}`,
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
  const status = opp.filledAt ? "filled" as const : hasEnded({ dates: opp.dates }) ? "ended" as const : undefined;
  const requestCount = await getRequestCount("opportunity", slug);
  const image = listingImage(opp.teamPhoto) || listingImage(opp.previewImage) || undefined;
  const photos = (opp.photos || []).filter((p) => p && p !== image);

  // Event name leads; team name is the sub-line (or the title when there's no event).
  const head = listingHeadline(opp.tournament, opp.teamName);
  const titleCls = "text-3xl sm:text-[42px] font-bold leading-tight text-white";
  return (
    <TeamListingView
        titleText={listingHeadlineText(opp.tournament, opp.teamName)}
        title={head.subtitle
          ? <h1 className={titleCls}>{head.title}</h1>
          : <InlineEditField ownerId={ownerId} listingType="guest" listingId={opp.id} field="teamName" value={opp.teamName} maxChars={LISTING_TITLE_MAX} tag="h1" className={titleCls} />}
        subtitle={head.subtitle}
        location={location}
        ageGroup={metaLine([[opp.ageGroup, opp.gender].filter(Boolean).join(" ")])}
        dates={opp.dates}
        level={opp.level}
        positions={opp.positionsNeeded}
        description={opp.description ? (
          <InlineEditField ownerId={ownerId} listingType="guest" listingId={opp.id} field="description" value={opp.description} maxChars={LISTING_DESCRIPTION_MAX} tag="div" className="[&>p]:mb-2 [&>p:last-child]:mb-0" multiline />
        ) : undefined}
        image={image}
        photos={photos.slice(0, 6)}
        videoUrl={opp.videoUrl}
        originalPostUrl={opp.originalPostUrl}
        sharePath={`/guest-play/${slug}`}
        status={status}
        requestCount={requestCount}
        ownerControls={
          <div className="flex flex-col items-end gap-2">
            <MarkFilledButton ownerId={ownerId} kind="opportunity" id={opp.id} slug={slug} filled={!!opp.filledAt} />
            <ManageListingButton ownerId={ownerId} listingType="guest" listingId={opp.id} />
          </div>
        }
        requestForm={<RequestSpotForm teamName={opp.teamName} tournament={opp.tournament} slug={slug} />}
      >

      {/* Existing listing extras (owner-managed); each renders nothing when empty.
          Phone and reviews are not shown on guest-play listings (contact goes through Request to play). */}
      <div className="mt-10 space-y-8">
        <ListingEventsSection listingType="guest" listingId={opp.id} listingSlug={slug} ownerId={ownerId} />
        <ListingPostsSidebar listingType="guest" listingId={opp.id} slug={slug} ownerId={ownerId} />
        {opp.socialMedia && (opp.socialMedia.facebook || opp.socialMedia.instagram) && (
          <SocialLinks facebook={opp.socialMedia.facebook} instagram={opp.socialMedia.instagram} />
        )}
        {opp.sponsors && opp.sponsors.length > 0 && <SponsorsSection sponsors={opp.sponsors} />}
        <InternalLinkBlock type="guest-play" />
      </div>
    </TeamListingView>
  );
}
