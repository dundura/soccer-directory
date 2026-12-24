import { getGuestPostBySlug, incrementGuestPostViewCount, getGuestPostComments, getPlayerProfileById, getTeamById } from "@/lib/db";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PLAYER_SEEKING_TEAM, TEAM_SEEKING_PLAYERS } from "@/lib/types";
import { MgpPage, MgpHero, MgpBackLink, MgpButton, MgpEyebrow, MgpVideo, OriginalPostLink, PostPhotos, metaLine } from "@/components/mgp/mgp-ui";
import { TeamListingView, DetailsWithImage, DEFAULT_PLAYER_LISTING_IMAGE, StatusPill, ClosedNotice } from "@/components/mgp/team-listing-view";
import { hasEnded } from "@/lib/listing-dates";
import { listingHeadline, listingHeadlineText } from "@/lib/listing-text";
import { getRequestCount } from "@/lib/mgp-engagement";
import { DeleteAccountButton, EditPostLink, MarkFilledButton } from "@/components/mgp/mark-filled";
import { ListingLivePanel, ShareButton } from "@/components/mgp/share";
import { AlertSignup } from "@/components/mgp/alert-signup";
import { Suspense } from "react";
import { GuestPostComments } from "./guest-post-comments";
import { RequestSpotForm } from "../../[slug]/request-spot-form";
import { guestPostMeta } from "@/lib/mgp-page-meta";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";
import { playerAvatarSrc } from "@/lib/mgp-avatars";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return guestPostMeta("snm", slug);
}

const ageGender = (a?: string, g?: string) => [a, g].filter(Boolean).join(" ");

export default async function GuestPostDetailPage({ params }: Props) {
  const { slug } = await params;
  const post = await getGuestPostBySlug(slug);
  if (!post) notFound();

  await incrementGuestPostViewCount(slug);
  const isTeamPost = post.category === TEAM_SEEKING_PLAYERS;
  const isPlayerPost = post.category === PLAYER_SEEKING_TEAM;
  const isListing = isTeamPost || isPlayerPost;
  // Comment threads stay on the older forum categories (and on any post that already has replies).
  const showComments = !isListing || post.commentCount > 0;
  const comments = showComments ? await getGuestPostComments(post.id) : [];

  const commentsBlock = showComments ? (
    <div className="mt-10">
      <GuestPostComments
        postId={post.id}
        postSlug={slug}
        postUserId={post.userId}
        initialComments={comments.map((c) => ({ id: c.id, body: c.body, userId: c.userId, userName: c.userName, createdAt: c.createdAt }))}
      />
    </div>
  ) : null;

  // Only team posts expire (after their event dates); player posts stay up (Neil 2026-12-17).
  const status = post.filledAt ? "filled" as const : !isPlayerPost && hasEnded({ endsAt: post.endsAt, dates: post.eventDates }) ? "ended" as const : undefined;
  // Players: "Hide listing" instead of Mark as filled (Neil 2026-12-17).
  const markFilled = isListing ? <MarkFilledButton ownerId={post.userId} kind="post" id={post.id} slug={slug} filled={!!post.filledAt} labels={isPlayerPost ? ["Hide listing", "Show listing"] : undefined}
    confirmText={isPlayerPost ? "Teams won't see it or be able to message you. You'll still get email alerts, and you can show it again any time." : undefined} /> : null;

  if (isTeamPost) {
    const requestCount = await getRequestCount("post", slug);
    // The team's Soccer Near Me page (one team, two sites; Neil 2026-12-17).
    const team = post.teamId ? await getTeamById(post.teamId).catch(() => null) : null;
    // Event name leads; the post's own title is the sub-line (or the title when there's no event).
    const head = listingHeadline(post.eventName, post.title);
    return (
      <TeamListingView
          sharePath={`/guest-play/posts/${slug}`}
          trip={/^abroad$/i.test((post.location || "").trim())}
          showcase={/showcase/i.test(`${post.eventName || ""} ${post.title || ""}`)}
          status={status}
          requestCount={requestCount}
          addedByAdmin={post.addedByAdmin}
          ownerControls={markFilled}
          titleText={listingHeadlineText(post.eventName, post.title)}
          title={<h1 className="text-3xl sm:text-[42px] font-bold leading-tight text-white">{head.title}</h1>}
          subtitle={head.subtitle}
          teamProfile={team ? { name: team.name, href: `https://www.soccer-near-me.com/teams/${team.slug}`, logo: team.logo } : undefined}
          location={metaLine([post.location])}
          ageGroup={metaLine([ageGender(post.ageGroup, post.gender)])}
          dates={post.eventDates}
          level={post.level}
          positions={post.position}
          description={post.body}
          image={post.photos?.[0]}
          photos={post.photos?.slice(1)}
          videoUrl={post.videoUrl}
          originalPostUrl={post.originalPostUrl}
          originalPoster={post.originalPoster}
          websiteUrl={post.websiteUrl}
          requestForm={<RequestSpotForm kind="post" slug={slug} teamName={post.title} tournament={post.eventName || post.title} />}
        >
          {commentsBlock}
        </TeamListingView>
    );
  }

  const profile = post.playerProfileId ? await getPlayerProfileById(post.playerProfileId).catch(() => null) : null;
  const contactBlocked = profile ? !profile.contactAvailable : false;

  return (
    <MgpPage hero={
      <MgpHero>
        <div className="flex items-start justify-between gap-3">
          <MgpBackLink tone="light" href={isPlayerPost ? "/guest-play?view=players#listings" : "/guest-play"}>
            {isPlayerPost ? "All player posts" : "All guest play listings"}
          </MgpBackLink>
          <div className="flex items-start gap-4">
            {!isPlayerPost && <ShareButton path={`/guest-play/posts/${slug}`} title={post.title} />}
            {isListing && !isPlayerPost && <EditPostLink ownerId={post.userId} slug={slug} />}
            {!isPlayerPost && markFilled}
          </div>
        </div>
        {!isPlayerPost && <MgpEyebrow tone="light">{post.category}</MgpEyebrow>}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="min-w-0">
            {isListing && status && !isPlayerPost && <StatusPill status={status} />}
            <h1 className="text-3xl sm:text-[38px] font-bold leading-tight text-white">{post.title}</h1>
            <p className="text-[15px] text-white/80 mt-1">
              {post.addedByAdmin ? [[post.ageGroup, post.gender].filter(Boolean).join(" "), post.location, post.eventDates].filter(Boolean).join(" · ") : isPlayerPost ? [post.ageGroup, post.gender === "Boys" ? "Male" : post.gender === "Girls" ? "Female" : post.gender, post.position].filter(Boolean).join(" ") : `Posted by ${post.userName} · ${new Date(post.createdAt).toLocaleDateString()}`}
            </p>
          </div>
          {/* Ended or filled: the Contact button stays, greyed out. Players: Contact sits under the details. */}
          {!isPlayerPost && <div className="shrink-0">
            <MgpButton href={`/contact/guestpost/${slug}`} disabled={contactBlocked || (isListing && !!status)}
              disabledLabel={isListing && status ? (isPlayerPost ? "Not looking right now" : status === "filled" ? "This listing is filled" : "This listing has ended") : "This player is not accepting messages right now"}>
              Contact
            </MgpButton>
            {isListing && status ? <p className="mt-1.5 text-sm text-white/80 sm:text-right">{isPlayerPost ? "Not looking right now" : status === "filled" ? "Filled" : "This listing has ended"}</p>
              : contactBlocked && <p className="mt-1.5 text-sm text-white/80 sm:text-right">Not accepting messages right now</p>}
          </div>}
        </div>
      </MgpHero>
    }>
      {/* Players: the description sits right under the hero (Neil 2026-12-17). */}
      {isPlayerPost && <p className="mb-6 rounded-r-xl border-l-4 border-accent bg-[#EAF1F8] px-5 py-4 text-lg sm:text-[20px] font-semibold leading-relaxed text-primary whitespace-pre-line">{post.body}</p>}
      {isListing && !isPlayerPost && <Suspense fallback={null}><ListingLivePanel path={`/guest-play/posts/${slug}`} title={post.title} /></Suspense>}
      {isListing && (
        <DetailsWithImage
          items={[
            { label: "Position", value: post.position },
            { label: "Event", value: post.eventName },
            { label: "Dates", value: post.eventDates },
            { label: "Location", value: metaLine([post.location]) },
            { label: isPlayerPost ? "Birth year" : "Age group", value: metaLine([ageGender(post.ageGroup, isPlayerPost ? (post.gender === "Boys" ? "Male" : post.gender === "Girls" ? "Female" : post.gender) : post.gender)]) },
            { label: "Playing level", value: post.level },
          ]}
          image={post.photos?.[0] || (isPlayerPost ? playerAvatarSrc(post) : undefined)}
          avatar={!post.photos?.[0] && isPlayerPost && !!playerAvatarSrc(post)}
          originalPostUrl={post.originalPostUrl}
          originalPoster={post.originalPoster}
          fallbackImage={DEFAULT_PLAYER_LISTING_IMAGE}
          alt={post.photos?.[0] ? post.title : ""}
          action={isPlayerPost ? (
            <MgpButton href={`/contact/guestpost/${slug}`} disabled={contactBlocked || !!status} disabledLabel={status ? "Not looking right now" : "Not accepting messages right now"}>Contact</MgpButton>
          ) : undefined}
        />
      )}

      <div className={isPlayerPost ? "space-y-6" : "py-5 space-y-6"}>
        {!isPlayerPost && <p className="text-lg sm:text-[21px] leading-relaxed text-primary whitespace-pre-line">{post.body}</p>}
        <PostPhotos photos={isListing ? post.photos?.slice(1) : post.photos} alt={post.title} />
        <MgpVideo url={post.videoUrl} />
      </div>

      {!isListing && post.originalPostUrl && (
        <div className="border-t border-gray-200 pt-6 pb-2 text-[17px] font-bold"><OriginalPostLink url={post.originalPostUrl} by={post.originalPoster} /></div>
      )}
      {profile && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-4 border-t border-gray-200 pt-6 pb-2">
          {profile && (
            <a href={`/players/${profile.slug}`} className="inline-flex items-center gap-2 text-[17px] font-bold text-primary hover:text-accent sm:mr-14">
              View player profile <span aria-hidden="true">→</span>
            </a>
          )}
        </div>
      )}
      {isListing && status && !isPlayerPost && <ClosedNotice status={status} />}
      {/* Players: Hide listing sits at the bottom of the page (Neil 2026-12-17). */}
      {isPlayerPost && <div className="mt-4 flex flex-wrap items-center gap-6 border-t border-gray-200 pt-5 [&_button]:!text-accent [&_div]:!text-left"><EditPostLink ownerId={post.userId} slug={slug} dark /><span className="flex items-center gap-6">{markFilled}<DeleteAccountButton ownerId={post.userId} /></span></div>}
      {isListing && (
        <div className="mt-8">
          <Suspense fallback={null}><AlertSignup defaultKind="player" compact /></Suspense>
        </div>
      )}
      <AmazonPicksStrip site="mgp" placement="inline" />
      {commentsBlock}
    </MgpPage>
  );
}
