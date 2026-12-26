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
import { getRequestCount } from "@/lib/mgp-engagement";
import { MarkFilledButton } from "@/components/mgp/mark-filled";
import { FollowButton } from "@/components/mgp/follow-button";
import { GuestEventsList } from "@/components/mgp/guest-events-list";
import { eventAgeGender, eventLocation, formatEventDates, getListingEvents, getRequestCountsByEvent, openEvents } from "@/lib/guest-events";
import { getFollowerCount } from "@/lib/mgp-follows";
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
  const { ogMeta, ownImage } = await import("@/lib/og");
  const event = displayValue(opp.tournament);
  const multi = openEvents(await getListingEvents(opp), opp.filledAt).length >= 2;
  return ogMeta(
    multi ? `${opp.teamName} | Guest Player Opportunities` : `${listingHeadlineText(opp.tournament, opp.teamName)} | Guest Player Opportunity`,
    plainText(opp.description) || `${joinParts([opp.level, "guest player opportunity for", joinParts([opp.ageGroup, opp.gender], " ")], " ")}${event ? ` at ${event}` : ""} in ${joinParts([opp.city, opp.state], ", ")}`,
    ownImage(opp.imageUrl, opp.teamPhoto, opp.logo),
    `/guest-play/${slug}`,
  );
}

export default async function GuestDetailPage({ params }: Props) {
  const { slug } = await params;
  const opp = await getGuestBySlug(slug);
  if (!opp) notFound();
  const ownerId = await getListingOwner("guest", slug);
  const [allEvents, requestCount, requestCounts, followerCount] = await Promise.all([
    getListingEvents(opp),
    getRequestCount("opportunity", slug),
    getRequestCountsByEvent(slug),
    getFollowerCount(opp.id),
  ]);
  const open = openEvents(allEvents, opp.filledAt);
  const multi = allEvents.length >= 2;
  // Open events in the owner's order, then ended / filled ones (greyed) at the bottom.
  const listed = [...open, ...allEvents.filter((e) => !open.includes(e))];
  // One open event (or none left): that event drives the header and the details column.
  const ev = open[0] || allEvents[0];
  const status = opp.filledAt ? "filled" as const
    : open.length ? undefined
    : allEvents.every((e) => e.status === "filled") ? "filled" as const : "ended" as const;
  const image = listingImage(opp.teamPhoto) || undefined; // owner's own image only; none = no image
  const photos = (opp.photos || []).filter((p) => p && p !== image);

  // 2+ events: the club/team name is the title. One event: event name leads.
  // Sub-line always: "Team · Location", or just "Location" when the title is the team.
  const head = multi ? { title: opp.teamName, subtitle: "" } : listingHeadline(ev.name, opp.teamName);
  const heroPlace = multi ? [opp.city, opp.state].filter(Boolean).join(", ") : eventLocation(ev, { city: opp.city, state: opp.state });
  const subLine = metaLine([head.subtitle, heroPlace]);
  const titleCls = "text-3xl sm:text-[42px] font-bold leading-tight text-white";
  const listingPlace = { city: opp.city, state: opp.state };
  const follow = (tone: "light" | "dark") => <FollowButton listingId={opp.id} clubName={opp.teamName} tone={tone} />;
  return (
    <TeamListingView
        titleText={multi ? opp.teamName : listingHeadlineText(ev.name, opp.teamName)}
        title={head.subtitle
          ? <h1 className={titleCls}>{head.title}</h1>
          : <InlineEditField ownerId={ownerId} listingType="guest" listingId={opp.id} field="teamName" value={opp.teamName} maxChars={LISTING_TITLE_MAX} tag="h1" className={titleCls} />}
        subtitle={subLine}
        location={multi ? [opp.city, opp.state].filter(Boolean).join(", ") : eventLocation(ev, listingPlace)}
        ageGroup={multi ? undefined : metaLine([eventAgeGender(ev)])}
        dates={multi ? undefined : formatEventDates(ev)}
        level={multi ? opp.level : ev.level || opp.level}
        positions={multi ? undefined : ev.positions}
        followerCount={followerCount}
        eventsList={
          <GuestEventsList events={listed} openIds={open.map((e) => e.id)} listing={{ ...listingPlace, level: opp.level }} ownerId={ownerId} requestCounts={requestCounts} follow={follow("dark")} />
        }
        description={opp.description ? (
          <InlineEditField ownerId={ownerId} listingType="guest" listingId={opp.id} field="description" value={opp.description} maxChars={LISTING_DESCRIPTION_MAX} tag="div" className="[&>p]:mb-2 [&>p:last-child]:mb-0" multiline />
        ) : undefined}
        image={image}
        photos={photos.slice(0, 6)}
        videoUrl={opp.videoUrl}
        originalPostUrl={multi ? opp.originalPostUrl : ev.originalPostUrl || opp.originalPostUrl}
        sharePath={`/guest-play/${slug}`}
        status={status}
        requestCount={requestCount}
        ownerControls={
          <div className="flex flex-col items-end gap-2">
            <MarkFilledButton ownerId={ownerId} kind="opportunity" id={opp.id} slug={slug} filled={!!opp.filledAt} />
            <ManageListingButton ownerId={ownerId} listingType="guest" listingId={opp.id} />
          </div>
        }
        requestForm={<RequestSpotForm teamName={opp.teamName} tournament={ev.name || opp.tournament} slug={slug}
          events={open.length >= 2 ? open.map((e) => ({ id: e.id, label: metaLine([e.name, formatEventDates(e), eventAgeGender(e)]) })) : undefined} />}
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
